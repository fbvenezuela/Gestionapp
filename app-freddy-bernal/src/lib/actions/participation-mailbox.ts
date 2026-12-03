import 'server-only';
import { z } from 'zod';
import { withAnon } from '../db';
import type { Sql } from '../db/core';
import { isDemo } from '../env';
import { sealContact } from '../participation/contact-crypto';
import {
  generatedPhrase, newCaseCode, newFill, openFill, phraseDigest, phraseTokenValid, powChallenge, proofValid, sealUpload, MIN_FILL_SECONDS,
} from '../participation/codes';
import { clientIp, ipKey, networkOf, scopeKey, ParticipationConfigError } from '../participation/keys';
import {
  ENDPOINT_STEPS, MAILBOX_IDS, similarCountOf, typeFits, type EndpointStep, type MailboxId, type PhraseResponse, type SendResponse,
  type SimilarResponse, type StartResponse,
} from '../participation/mailboxes';
import { CORRUPTION_DAILY, CORRUPTION_HOURLY } from '../participation/memory-limit';
import { DEMO_CORRUPTION_TEXT } from '../participation/mailbox-texts';
import { ownPhraseProblem } from '../participation/phrase';
import { turnstileEnabled, verifyTurnstile } from '../participation/turnstile';
import type { RequestInput } from '../participation/input';
import { NO_CONTACT_KEY_TEXT, TURNSTILE_TEXT, checkRequest, failureOf, queueReceiptEmail, wantsEmail } from './participation-core';

// The ONE way in of the three mailboxes (decision 3 of 03/12/2026): /api/atencion/enviar (with JavaScript) and the
// no-JavaScript form of /atencion/buzones (a server action on that page) both call this, with the mailbox only in the
// body. Steps (the body's «paso»): «empezar» (the send's key, its sealed code, a proof-of-work challenge and a phrase),
// «frase» (another phrase), «parecidos» («¿Se suma?», vías only: a count, never an id) and «enviar».
//
//   * The code is made at «empezar» and travels sealed (codes.ts); the frase clave is stored only as its slow hash.
//   * Soft checks (the fill time, the proof of work, a fill token that is gone): a send that misses one is still taken and
//     goes to «Por revisar (posible envío masivo)» (requests.suspect). Turnstile, when configured, is a hard check, and
//     Cloudflare is never told the person's address.
//   * The Buzón de corrupción (decision 6): no rate-limit row in the database (the limit lives in this server's memory),
//     no confirmation email, and in the demo nothing of what the visitor writes or attaches is stored (decision 8).
//   * Nothing here logs a code, a phrase, a text, a contact or a file name (failureOf logs a fixed text and the state).

export const SEND_TEXTS = {
  invalid: 'No se pudo enviar. Recargue la página e intente de nuevo.',
  wrongMailbox: 'No se pudo enviar. Recargue la página e intente de nuevo.',
  phraseToken: 'La frase sugerida venció. Toque «Otra frase» o escriba la suya.',
  rate: 'Se hicieron demasiados envíos seguidos desde esta red. Espere un rato e intente de nuevo.',
} as const;

const phraseSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('generated'), text: z.string().max(200), token: z.string().max(200) }),
  z.object({ kind: z.literal('own'), text: z.string().max(400) }),
]);
const pointSchema = z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) });
const fillFields = { key: z.string().uuid(), fillToken: z.string().max(2000) };

export const endpointSchema = z.discriminatedUnion('paso', [
  z.object({ paso: z.literal('empezar') }),
  z.object({ paso: z.literal('frase'), ...fillFields }),
  z.object({ paso: z.literal('parecidos'), ...fillFields, categoryId: z.string().uuid(), point: pointSchema }),
  z.object({
    paso: z.literal('enviar'),
    buzon: z.enum(MAILBOX_IDS),
    ...fillFields,
    proof: z.string().max(40).nullable(),
    turnstile: z.string().max(4096).nullable(),
    phrase: phraseSchema,
    sumarse: z.boolean(),
    request: z.unknown(),
  }),
]);
export type ParsedEndpointBody = z.infer<typeof endpointSchema>;
type SendParsed = Extract<ParsedEndpointBody, { paso: 'enviar' }>;

export type CallContext = { ip: string; demo?: boolean; now?: number };

/** «Empezar». */
export function startStep(now = Date.now()): StartResponse {
  try {
    const f = newFill(now);
    return { ok: true, key: f.key, fillToken: f.fillToken, challenge: powChallenge(f.key), phrase: generatedPhrase(f.key) };
  } catch (e) {
    return { ok: false, error: failureOf(e, 'buzones empezar').error };
  }
}

/** «Otra frase». */
export function phraseStep(body: { key: string; fillToken: string }, now = Date.now()): PhraseResponse {
  if (!openFill(body.fillToken, body.key, now)) return { ok: false, error: SEND_TEXTS.invalid };
  return { ok: true, phrase: generatedPhrase(body.key) };
}

/** «¿Se suma?»: how many open vías reports of the same category within 100 m (only points saved with consent). */
export async function similarStep(body: { key: string; fillToken: string; categoryId: string; point: { lat: number; lng: number } }, ctx: CallContext): Promise<SimilarResponse> {
  if (!openFill(body.fillToken, body.key, ctx.now)) return { ok: false, error: SEND_TEXTS.invalid };
  try {
    const n = await withAnon(async (sql) => {
      const r = await sql.one<{ v: { count: number } }>(
        `select citizen.similar_road(p_device_key => $1, p_ip_key => $2, p_category_id => $3, p_lat => $4, p_lng => $5) as v`,
        [scopeKey(`envio:${body.key}`), ipKey(ctx.ip), body.categoryId, body.point.lat, body.point.lng],
      );
      return r?.v.count ?? 0;
    });
    return { ok: true, similar: similarCountOf(n) };
  } catch (e) {
    return { ok: false, error: failureOf(e, 'buzones parecidos').error };
  }
}

/** What the demo keeps of a corruption send: the category, the municipality and a fixed sentence (decision 8). */
export function demoCorruption(input: RequestInput): RequestInput {
  return {
    ...input,
    description: DEMO_CORRUPTION_TEXT,
    sector: '',
    parishId: null,
    eventDate: null,
    anonymous: true,
    publishNameConsent: false,
    contact: null,
  };
}

type Receipt = { status: string; id: string; reference: string; kind: 'request' | 'support' };

async function submitWith(sql: Sql, input: RequestInput, o: { key: string; digest: string; code: string; deviceKey: string | null; ipKey: string | null; suspect: boolean }): Promise<Receipt> {
  const contact = !input.anonymous && input.contact ? sealContact(input.contact) : { name: null, email: null, phone: null, channel: 'none' as const };
  const r = await sql.one<{ v: Receipt }>(
    `select citizen.submit_request(
       p_submission_key => $1, p_secret_digest => $2, p_device_key => $3, p_ip_key => $4, p_type => $5, p_category_id => $6,
       p_title => $7, p_description => $8, p_municipality_id => $9, p_parish_id => $10, p_sector => $11, p_location_reference => $12,
       p_event_date => $13::date, p_lat => $14, p_lng => $15, p_location_consent => $16, p_anonymous => $17,
       p_publish_name_consent => $18, p_linked_item_id => $19, p_contact_name => $20, p_contact_email => $21,
       p_contact_phone => $22, p_contact_channel => $23, p_reference => $24, p_suspect => $25) as v`,
    [
      o.key, o.digest, o.deviceKey, o.ipKey, input.type, input.categoryId, input.title, input.description, input.municipalityId, input.parishId,
      input.sector, input.type === 'denuncia' ? '' : input.locationReference, input.eventDate, input.point?.lat ?? null, input.point?.lng ?? null,
      !!input.point && input.locationConsent, input.anonymous, !input.anonymous && input.publishNameConsent, input.linkedItemId,
      contact.name, contact.email, contact.phone, contact.channel, o.code, o.suspect,
    ],
  );
  return r!.v;
}

async function joinWith(sql: Sql, input: RequestInput, o: { key: string; digest: string; code: string; deviceKey: string; ipKey: string }): Promise<Receipt | null> {
  if (!input.point) return null;
  const contact = !input.anonymous && input.contact ? sealContact(input.contact) : { name: null, email: null, phone: null, channel: 'none' as const };
  const r = await sql.one<{ v: Receipt | { status: 'none' } }>(
    `select citizen.join_road(p_submission_key => $1, p_secret_digest => $2, p_device_key => $3, p_ip_key => $4, p_reference => $5,
       p_category_id => $6, p_lat => $7, p_lng => $8, p_note => $9, p_contact_name => $10, p_contact_email => $11,
       p_contact_phone => $12, p_contact_channel => $13) as v`,
    [o.key, o.digest, o.deviceKey, o.ipKey, o.code, input.categoryId, input.point.lat, input.point.lng, input.title, contact.name, contact.email, contact.phone, contact.channel],
  );
  return r!.v.status === 'ok' ? (r!.v as Receipt) : null;
}

const isUniqueViolation = (e: unknown) => (e as { code?: string })?.code === '23505';

/** «Enviar». */
export async function sendStep(body: SendParsed, ctx: CallContext): Promise<SendResponse> {
  const now = ctx.now ?? Date.now();
  const demo = ctx.demo ?? isDemo();
  const checked = checkRequest(body.request);
  if (!checked.ok) {
    const field = Object.keys(checked.fieldErrors ?? {})[0];
    return { ok: false, error: field ? checked.fieldErrors![field] : checked.error, field };
  }
  let input = checked.input;
  // The mailbox in the body must take this kind of request; «¿Se suma?» is the Reporte de vías' only.
  if (!typeFits(input.type, body.buzon) || (body.sumarse && body.buzon !== 'vias')) return { ok: false, error: SEND_TEXTS.wrongMailbox };
  const corruption = body.buzon === 'corrupcion';
  if (turnstileEnabled() && !(await verifyTurnstile(body.turnstile, ''))) return { ok: false, error: TURNSTILE_TEXT };

  // The soft checks.
  const fill = openFill(body.fillToken, body.key, now);
  let suspect = !fill || now - fill.startedAt < MIN_FILL_SECONDS * 1000;
  if (!proofValid(powChallenge(body.key), body.proof)) suspect = true;
  let code = fill?.code ?? newCaseCode();

  // The frase clave.
  const phrase = body.phrase;
  if (phrase.kind === 'generated') {
    if (!phraseTokenValid(body.key, phrase.text, phrase.token)) return { ok: false, error: SEND_TEXTS.phraseToken, field: 'phrase' };
  } else {
    const c = input.contact;
    const problem = ownPhraseProblem(phrase.text, [code, c?.email, c?.phone, c?.name]);
    if (problem) return { ok: false, error: problem, field: 'phrase' };
  }

  if (corruption) {
    const net = networkOf(ctx.ip);
    if (!CORRUPTION_HOURLY.hit(net, now) || !CORRUPTION_DAILY.hit(net, now)) return { ok: false, error: SEND_TEXTS.rate };
    if (demo) input = demoCorruption(input);
  }
  const keys = corruption ? { deviceKey: null, ipKey: null } : { deviceKey: scopeKey(`envio:${body.key}`), ipKey: ipKey(ctx.ip) };

  try {
    for (let attempt = 0; ; attempt++) {
      const digest = await phraseDigest(code, phrase.text);
      try {
        const r = await withAnon(async (sql) => {
          if (body.sumarse && keys.deviceKey && keys.ipKey) {
            const joined = await joinWith(sql, input, { key: body.key, digest, code, deviceKey: keys.deviceKey, ipKey: keys.ipKey });
            if (joined) return joined;
          }
          return submitWith(sql, input, { key: body.key, digest, code, ...keys, suspect });
        });
        // A confirmation email only outside the corruption mailbox (an inbox is seen by others).
        if (!corruption) queueReceiptEmail(wantsEmail(input.anonymous ? null : input.contact), r.reference, r.kind);
        const uploadToken = corruption && demo ? null : sealUpload({ reference: r.reference, digest }, now);
        return { ok: true, reference: r.reference, uploadToken };
      } catch (e) {
        // Another case already has this code (80 bits: practically never): a new one.
        if (isUniqueViolation(e) && attempt < 3) {
          code = newCaseCode();
          continue;
        }
        throw e;
      }
    }
  } catch (e) {
    if (e instanceof ParticipationConfigError && input.contact && !input.anonymous) return { ok: false, error: NO_CONTACT_KEY_TEXT, field: 'contact' };
    return { ok: false, error: failureOf(e, 'buzones envío').error };
  }
}

/** Any step of the one address. */
export async function endpointStep(raw: unknown, ctx: CallContext): Promise<StartResponse | PhraseResponse | SimilarResponse | SendResponse> {
  const p = endpointSchema.safeParse(raw);
  if (!p.success) return { ok: false, error: SEND_TEXTS.invalid };
  const b = p.data;
  switch (b.paso) {
    case 'empezar':
      return startStep(ctx.now);
    case 'frase':
      return phraseStep(b, ctx.now);
    case 'parecidos':
      return similarStep(b, ctx);
    case 'enviar':
      return sendStep(b, ctx);
  }
}

/** The steps, for the route's own check. */
export const STEPS: readonly EndpointStep[] = ENDPOINT_STEPS;
export const isMailbox = (v: unknown): v is MailboxId => typeof v === 'string' && (MAILBOX_IDS as readonly string[]).includes(v);
/** The visitor's address as the route sees it (never stored: only its network's HMAC, and only outside corruption). */
export { clientIp };
