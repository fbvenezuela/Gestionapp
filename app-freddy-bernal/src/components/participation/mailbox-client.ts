'use client';

import {
  MAILBOX_ENDPOINTS, MAILBOX_FETCH_INIT, type EndpointBody, type PhraseResponse, type ProofOfWorkChallenge, type SendResponse, type SimilarResponse,
  type StartResponse,
} from '@/lib/participation/mailboxes';

// The browser's side of the one neutral endpoint (decision 3 of 03/12/2026): every step is a POST to the same address
// with the mailbox only in the body, without cookies, saying only the site's origin, never cached. Files go one by one
// with the receipt's short-lived upload token. Nothing here touches storage, the address, the title or the history.

const NETWORK = 'No se pudo conectar. Revise la señal e intente de nuevo. Lo escrito sigue aquí.';

async function post<T extends { ok: boolean }>(body: EndpointBody): Promise<T | { ok: false; error: string }> {
  try {
    const res = await fetch(MAILBOX_ENDPOINTS.send, { ...MAILBOX_FETCH_INIT, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = (await res.json().catch(() => null)) as T | null;
    return data ?? { ok: false, error: NETWORK };
  } catch {
    return { ok: false, error: NETWORK };
  }
}

export const startSend = () => post<StartResponse>({ paso: 'empezar' });
export const anotherPhrase = (key: string, fillToken: string) => post<PhraseResponse>({ paso: 'frase', key, fillToken });
export const similarRoad = (key: string, fillToken: string, categoryId: string, point: { lat: number; lng: number }) =>
  post<SimilarResponse>({ paso: 'parecidos', key, fillToken, categoryId, point });
export const sendMailbox = (body: Extract<EndpointBody, { paso: 'enviar' }>) => post<SendResponse>(body) as Promise<SendResponse>;

/** One photo with the receipt's upload token. Never throws. */
export async function uploadPhoto(token: string, file: File): Promise<{ ok: true } | { ok: false; error: string }> {
  const fd = new FormData();
  fd.set('token', token);
  fd.set('file', file, 'foto.jpg');
  try {
    const res = await fetch(MAILBOX_ENDPOINTS.files, { method: 'POST', body: fd, credentials: 'omit', referrerPolicy: 'strict-origin', cache: 'no-store' });
    const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    if (res.ok && body.ok) return { ok: true };
    return { ok: false, error: body.error ?? 'No se pudo subir la foto. Intente de nuevo.' };
  } catch {
    return { ok: false, error: 'No se pudo subir la foto. Revise la señal e intente de nuevo.' };
  }
}

function zeroBits(bytes: Uint8Array): number {
  let n = 0;
  for (const b of bytes) {
    if (b === 0) {
      n += 8;
      continue;
    }
    return n + Math.clz32(b) - 24;
  }
  return n;
}

/** The light proof of work of a send (a soft check): a number whose SHA-256 with the salt starts with `bits` zero bits.
 * Null when the browser cannot (the send still goes, to «Por revisar»). */
export async function solveProof(c: ProofOfWorkChallenge, limit = 2_000_000): Promise<string | null> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) return null;
  const enc = new TextEncoder();
  for (let i = 0; i < limit; i++) {
    const digest = new Uint8Array(await subtle.digest('SHA-256', enc.encode(`${c.salt}:${i}`)));
    if (zeroBits(digest) >= c.bits) return String(i);
  }
  return null;
}
