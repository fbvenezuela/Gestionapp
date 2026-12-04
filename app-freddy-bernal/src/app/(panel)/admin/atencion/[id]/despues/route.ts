import type { NextRequest } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { withUser } from '@/lib/db';
import { friendlyDbError } from '@/lib/db/core';
import { isUuid, jsonResponse, maxAttachmentBytes, sameOrigin } from '@/lib/actions/participation-core';
import { deskAccess } from '@/lib/domain/attention';
import { reencodePhoto } from '@/lib/participation/photo-reencode';
import { attachmentStorageKey } from '@/lib/participation/files';
import { readFormCapped } from '@/lib/request-body';
import { bucketStore } from '@/lib/storage/buckets';

const NOT_YOURS = 'La foto del después va en un reporte de vías que usted atiende.';
const CHECK = 'Marque que revisó que no se ven caras, placas de vehículos ni números de casa.';

// «Foto del después» of a Reporte de vías (decision 14 of 03/12/2026): Administración, the coordinator or the area head
// uploads it with the check of faces, plates and house numbers; the server re-encodes it (a new JPEG without metadata,
// ≤ 1,600 px), add_after_photo() decides AS THE PERSON (a vías report they may work; Administración any vías report)
// and only then it is written to the private bucket; a replaced photo's file goes. The case then counts as «Arreglado»
// on the public map; the photo itself is never public. GET serves it to whoever reads the row (RLS).
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return jsonResponse(403, { ok: false, error: 'No permitido.' });
  const { id } = await params;
  if (!isUuid(id)) return jsonResponse(404, { ok: false, error: NOT_YOURS });
  const s = await getSession();
  if (!s || !s.mfaOk) return jsonResponse(401, { ok: false, error: 'Entre de nuevo.' });
  if (!deskAccess(s.roles).afterPhoto) return jsonResponse(403, { ok: false, error: NOT_YOURS });
  const max = maxAttachmentBytes();
  const body = await readFormCapped(req, max + 64 * 1024);
  if (!body.ok) return jsonResponse(body.reason === 'too_big' ? 413 : 400, { ok: false, error: 'No llegó la foto. Vuelva a intentarlo.' });
  const file = body.form.get('file');
  if (!file || typeof file === 'string') return jsonResponse(400, { ok: false, error: 'No llegó la foto. Vuelva a intentarlo.' });
  if (body.form.get('revisada') !== '1') return jsonResponse(422, { ok: false, error: CHECK });
  const photo = await reencodePhoto(new Uint8Array(await file.arrayBuffer()));
  if (!photo.ok) return jsonResponse(422, { ok: false, error: photo.error });
  const key = attachmentStorageKey({ mime: 'image/jpeg', ext: 'jpg', kind: 'image', photo: 'jpeg' });
  const store = bucketStore('participacion-privado');
  let written = false;
  try {
    const r = await withUser(s.claims, async (sql) => {
      const row = await sql.one<{ v: { replacedKey: string | null } }>(`select public.add_after_photo($1, $2, $3, $4, $5, true) as v`, [
        id, key, photo.bytes.length, photo.width, photo.height,
      ]);
      await store.put(key, photo.bytes, 'image/jpeg');
      written = true;
      return row!.v;
    });
    if (r.replacedKey) await store.remove(r.replacedKey).catch(() => {});
    return jsonResponse(200, { ok: true });
  } catch (e) {
    if (written) await store.remove(key).catch(() => {});
    const code = (e as { code?: string })?.code;
    if (code === '42501') return jsonResponse(404, { ok: false, error: NOT_YOURS });
    if (code === 'P0001') return jsonResponse(409, { ok: false, error: friendlyDbError(e) });
    console.error(`[atencion] foto del después: falló (estado ${code ?? 'sin código'})`);
    return jsonResponse(500, { ok: false, error: friendlyDbError(e) });
  }
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await getSession();
  if (!isUuid(id) || !s || !s.mfaOk) return new Response('No encontrado', { status: 404 });
  const row = await withUser(s.claims, (sql) => sql.one<{ storage_key: string }>(`select storage_key from public.request_after_photos where request_id = $1`, [id]));
  if (!row) return new Response('No encontrado', { status: 404 });
  const bytes = await bucketStore('participacion-privado').read(row.storage_key);
  if (!bytes) return new Response('No encontrado', { status: 404 });
  return new Response(bytes as Uint8Array<ArrayBuffer>, {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Disposition': 'inline; filename="despues.jpg"' },
  });
}
