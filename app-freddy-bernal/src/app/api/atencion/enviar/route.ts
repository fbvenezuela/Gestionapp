import type { NextRequest } from 'next/server';
import { headers } from 'next/headers';
import { clientIp, endpointStep } from '@/lib/actions/participation-mailbox';
import { jsonResponse, sameOrigin } from '@/lib/actions/participation-core';
import { readBodyCapped } from '@/lib/request-body';

// The one neutral address of the three mailboxes (decision 3 of 03/12/2026, MAILBOX_ENDPOINTS.send): every step of
// every mailbox is a POST here, the mailbox only in the JSON body (never in the path, the query or a header). No cookie
// is read or set; the answer is never cached. The steps are in src/lib/actions/participation-mailbox.ts.
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return jsonResponse(403, { ok: false, error: 'No permitido.' });
  const raw = await readBodyCapped(req, 64 * 1024);
  if (!raw) return jsonResponse(413, { ok: false, error: 'El envío es demasiado grande.' });
  let body: unknown;
  try {
    body = JSON.parse(new TextDecoder().decode(raw));
  } catch {
    return jsonResponse(400, { ok: false, error: 'No se pudo enviar. Recargue la página e intente de nuevo.' });
  }
  const r = await endpointStep(body, { ip: clientIp(await headers()) });
  return jsonResponse(200, r as unknown as Record<string, unknown>);
}
