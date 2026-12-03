import 'server-only';
import { createCipheriv, createDecipheriv, createHash, createHmac, hkdfSync, randomBytes, randomInt, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { participationPepper, secretDigest, type PepperConfig } from './keys';
import { PHRASE_RULES, type GeneratedPhrase, type ProofOfWorkChallenge } from './mailboxes';
import { normalizePhrase } from './phrase';
import { PHRASE_WORDS } from './phrase-words';
import { CASE_CODE_PATTERN, caseCodeFromBytes, normalizeAnyReference, normalizeSecret } from './receipt-code';

// The receipt of the three mailboxes (decision 4 of 03/12/2026), made and checked on the server only:
//   * the code «AC-XXXX-XXXX-XXXX-XXXX»: 80 random bits (crypto.randomBytes), made at «Empezar» and kept inside the
//     send's sealed fill token (the browser cannot read or choose it); the database refuses a repeated one and the send
//     makes another;
//   * the frase clave: written by the person or four words of PHRASE_WORDS (crypto.randomInt), stored only as a slow
//     hash: scrypt (N = 2^15, r = 8, p = 1, 64 MiB at most, async) of its canonical form (phrase.ts), with a salt that is
//     the HMAC of the code under the pepper, so it is computed from the code alone, ALWAYS (also for a code that does
//     not exist: a wrong code and a wrong phrase take the same time);
//   * the sealed tokens of the one neutral endpoint: the fill token (the send's key, its code and when it started) and
//     the upload token of the receipt (its code and digest, 30 minutes); AES-256-GCM with keys derived from the pepper,
//     so they say nothing to whoever holds them;
//   * the light proof of work of a send (a soft check: without it the send goes to «Por revisar»).
// The old receipts («AC-2026-XXXXXX» + «XXXX-XXXX-XXXX-XXXX») keep their HMAC digest (keys.ts).

export const SCRYPT_PARAMS = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 } as const;

/** A new case code: 80 bits from the platform's strong source. */
export function newCaseCode(bytes: Uint8Array = randomBytes(10)): string {
  return caseCodeFromBytes(bytes);
}

const phraseSalt = (code: string, cfg?: PepperConfig) => createHmac('sha256', participationPepper(cfg)).update(`frase-sal:${code}`).digest();

/** What the database stores and compares for a code and its frase clave (hex, 64). Always computed. */
export function phraseDigest(code: string, phrase: string, cfg?: PepperConfig): Promise<string> {
  return new Promise((resolve, reject) =>
    scrypt(normalizePhrase(phrase), phraseSalt(code, cfg), 32, SCRYPT_PARAMS, (err, key) => (err ? reject(err) : resolve(key.toString('hex')))),
  );
}

/** Four words of the list (44 bits). */
export function generatePhraseText(): string {
  return Array.from({ length: PHRASE_RULES.generatedWords }, () => PHRASE_WORDS[randomInt(PHRASE_WORDS.length)]).join(' ');
}

const mac = (kind: string, value: string, cfg?: PepperConfig) => createHmac('sha256', participationPepper(cfg)).update(`${kind}:${value}`).digest();

/** A phrase the server made for this send's key, with its token (stored nowhere: the HMAC proves it at «Enviar»). */
export function generatedPhrase(key: string, cfg?: PepperConfig): GeneratedPhrase {
  const text = generatePhraseText();
  return { text, token: mac('frase-ficha', `${key}:${normalizePhrase(text)}`, cfg).toString('base64url') };
}

export function phraseTokenValid(key: string, text: string, token: string, cfg?: PepperConfig): boolean {
  const want = mac('frase-ficha', `${key}:${normalizePhrase(text)}`, cfg);
  const got = Buffer.from(String(token ?? ''), 'base64url');
  return got.length === want.length && timingSafeEqual(got, want);
}

// --- Sealed tokens -------------------------------------------------------------------------------------------------
const tokenKey = (purpose: string, cfg?: PepperConfig) => Buffer.from(hkdfSync('sha256', participationPepper(cfg), Buffer.alloc(0), purpose, 32));

function seal(purpose: string, body: Record<string, unknown>, cfg?: PepperConfig): string {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', tokenKey(purpose, cfg), iv);
  const data = Buffer.concat([c.update(JSON.stringify(body), 'utf8'), c.final()]);
  return Buffer.concat([iv, data, c.getAuthTag()]).toString('base64url');
}

function open<T>(purpose: string, token: unknown, cfg?: PepperConfig): T | null {
  try {
    if (typeof token !== 'string' || token.length > 2000) return null;
    const raw = Buffer.from(token, 'base64url');
    if (raw.length < 12 + 16 + 2) return null;
    const d = createDecipheriv('aes-256-gcm', tokenKey(purpose, cfg), raw.subarray(0, 12));
    d.setAuthTag(raw.subarray(raw.length - 16));
    return JSON.parse(Buffer.concat([d.update(raw.subarray(12, raw.length - 16)), d.final()]).toString('utf8')) as T;
  } catch {
    return null;
  }
}

/** How long a form may stay open before «Enviar» still finds its code (a person may take a day). */
export const FILL_TOKEN_HOURS = 24;
/** A send faster than this is not a person filling a form (a soft check). */
export const MIN_FILL_SECONDS = 3;

export type FillState = { key: string; code: string; startedAt: number };

/** «Empezar»: a send's key (its idempotency), its code and when it started. */
export function newFill(now = Date.now(), cfg?: PepperConfig): FillState & { fillToken: string } {
  const state = { key: randomUUID(), code: newCaseCode(), startedAt: now };
  return { ...state, fillToken: seal('fb-buzones-envio', { k: state.key, c: state.code, t: now }, cfg) };
}

/** The send's state, or null (tampered, from another pepper, too old, another key). */
export function openFill(token: unknown, key: unknown, now = Date.now(), cfg?: PepperConfig): FillState | null {
  const p = open<{ k: string; c: string; t: number }>('fb-buzones-envio', token, cfg);
  if (!p || p.k !== key || typeof p.t !== 'number' || !CASE_CODE_PATTERN.test(p.c)) return null;
  if (p.t > now + 60_000 || now - p.t > FILL_TOKEN_HOURS * 3_600_000) return null;
  return { key: p.k, code: p.c, startedAt: p.t };
}

/** The receipt's files: the code and digest for 30 minutes after «Enviar» (the phrase is not hashed again per file). */
export const UPLOAD_TOKEN_MINUTES = 30;
export function sealUpload(g: { reference: string; digest: string }, now = Date.now(), cfg?: PepperConfig): string {
  return seal('fb-buzones-adjuntos', { r: g.reference, d: g.digest, e: now + UPLOAD_TOKEN_MINUTES * 60_000 }, cfg);
}
export function openUpload(token: unknown, now = Date.now(), cfg?: PepperConfig): { reference: string; digest: string } | null {
  const p = open<{ r: string; d: string; e: number }>('fb-buzones-adjuntos', token, cfg);
  if (!p || typeof p.e !== 'number' || p.e < now || !/^[0-9a-f]{64}$/.test(p.d) || !normalizeAnyReference(p.r)) return null;
  return { reference: p.r, digest: p.d };
}

// --- The proof of work (a soft check) --------------------------------------------------------------------------------
/** Leading zero bits a send's proof needs: a moment on a phone, a cost for a script sending thousands. */
export const POW_BITS = 12;

export function powChallenge(key: string, cfg?: PepperConfig): ProofOfWorkChallenge {
  return { salt: mac('pow', key, cfg).toString('hex').slice(0, 24), bits: POW_BITS };
}

export function leadingZeroBits(bytes: Uint8Array): number {
  let n = 0;
  for (const b of bytes) {
    if (b === 0) {
      n += 8;
      continue;
    }
    n += Math.clz32(b) - 24;
    break;
  }
  return n;
}

export function proofValid(challenge: ProofOfWorkChallenge, proof: unknown): boolean {
  if (typeof proof !== 'string' || !/^[0-9]{1,12}$/.test(proof)) return false;
  return leadingZeroBits(createHash('sha256').update(`${challenge.salt}:${proof}`).digest()) >= challenge.bits;
}

// --- «Consultar mi solicitud» ---------------------------------------------------------------------------------------
/**
 * The code and what the person typed after it (the frase clave of a new code, or the old key of an «AC-2026-…» code)
 * as what the database compares; null when it cannot be a receipt. The slow hash runs every time, whatever was typed,
 * so a wrong code, a malformed one and a wrong phrase answer in the same time.
 */
export async function receiptGrantFor(code: string, secretOrPhrase: string, cfg?: PepperConfig): Promise<{ reference: string; digest: string } | null> {
  const ref = normalizeAnyReference(code);
  const isLong = !!ref && CASE_CODE_PATTERN.test(ref);
  const digest = await phraseDigest(isLong ? ref! : 'AC-0000-0000-0000-0000', secretOrPhrase, cfg);
  if (!ref) return null;
  if (isLong) return normalizePhrase(secretOrPhrase) ? { reference: ref, digest } : null;
  const secret = normalizeSecret(secretOrPhrase);
  return secret ? { reference: ref, digest: secretDigest(secret, cfg) } : null;
}
