'use server';

import { headers } from 'next/headers';
import { clientIp } from '../participation/keys';
import { CORRUPCION_WHEN, AYUDAS_FOR_WHOM, DEMO_CORRUPTION_CHECK } from '../participation/mailbox-texts';
import { isDoorMailbox } from '../participation/mailboxes';
import { isDemo } from '../env';
import { endpointSchema, sendStep } from './participation-mailbox';

// The three mailboxes without JavaScript (decision 3 of 03/12/2026): the forms inside the three <details> of
// /atencion/buzones post here (a server action on that same page: the address says nothing of the mailbox) and this
// calls the SAME send step as the endpoint (participation-mailbox.ts), with the mailbox only in the body. No proof of
// work without JavaScript, so such a send goes to «Por revisar». Photos need JavaScript.

export type NoJsMailboxState =
  | null
  | { status: 'error'; error: string; buzon: string; values: Record<string, string> }
  | { status: 'sent'; code: string; phrase: string; buzon: string };

const text = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === 'string' ? v.slice(0, 4000) : '';
};
const on = (fd: FormData, k: string) => fd.get(k) === 'on';

export async function sendMailboxWithoutJs(_prev: NoJsMailboxState, fd: FormData): Promise<NoJsMailboxState> {
  const buzon = text(fd, 'buzon');
  const values: Record<string, string> = {};
  for (const k of ['categoryId', 'forWhom', 'what', 'detail', 'municipalityId', 'sector', 'when', 'name', 'email', 'phone', 'ownPhrase']) values[k] = text(fd, k);
  const fail = (error: string): NoJsMailboxState => ({ status: 'error', error, buzon, values });
  if (!isDoorMailbox(buzon)) return fail('No se pudo enviar. Recargue la página e intente de nuevo.');
  if (buzon === 'corrupcion' && isDemo() && !on(fd, 'demoCheck')) return fail(`Marque «${DEMO_CORRUPTION_CHECK}»`);
  const own = text(fd, 'ownPhrase').trim();
  const phrase = own ? { kind: 'own' as const, text: own } : { kind: 'generated' as const, text: text(fd, 'phraseText'), token: text(fd, 'phraseToken') };
  const wantsContact = buzon === 'corrupcion' ? on(fd, 'wantsContact') : !on(fd, 'anonymous');
  const name = text(fd, 'name').trim();
  const email = text(fd, 'email').trim();
  const phone = text(fd, 'phone').trim();
  const contact = wantsContact && (name || email || phone) ? { name, email, phone, channel: email ? 'email' : phone ? 'phone' : 'none' } : null;
  const what = text(fd, 'what').trim();
  const detail = text(fd, 'detail').trim();
  const base = {
    categoryId: text(fd, 'categoryId'), municipalityId: text(fd, 'municipalityId') || null, parishId: null, sector: text(fd, 'sector').trim(),
    locationReference: '', eventDate: null, linkedItemId: null, publishNameConsent: false, privacyAccepted: on(fd, 'privacyAccepted'),
    anonymous: !contact, contact, point: null, locationConsent: false,
  };
  let request: Record<string, unknown>;
  if (buzon === 'ayudas') {
    const who = AYUDAS_FOR_WHOM.find((o) => o.value === text(fd, 'forWhom'))?.label ?? 'Sin indicar';
    request = { ...base, type: 'peticion', title: what, description: [detail || what, `Para quién: ${who}`].join('\n\n') };
  } else if (buzon === 'vias') {
    request = { ...base, type: 'reporte', title: what, description: what.length >= 10 ? what : `Reporte de vías: ${what}` };
  } else {
    const when = CORRUPCION_WHEN.find((o) => o.value === text(fd, 'when'))?.label;
    request = { ...base, type: 'denuncia', title: text(fd, 'categoryName') || 'Denuncia', description: when ? `${detail}\n\nCuándo: ${when}` : detail };
  }
  const body = endpointSchema.safeParse({
    paso: 'enviar', buzon, key: text(fd, 'key'), fillToken: text(fd, 'fillToken'), proof: null, turnstile: text(fd, 'cf-turnstile-response') || null,
    phrase, sumarse: false, request,
  });
  if (!body.success || body.data.paso !== 'enviar') return fail('No se pudo enviar. Recargue la página e intente de nuevo.');
  const r = await sendStep(body.data, { ip: clientIp(await headers()) });
  if (!r.ok) return fail(r.error);
  return { status: 'sent', code: r.reference, phrase: phrase.text, buzon };
}
