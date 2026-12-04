import { NextResponse, type NextRequest } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { withUser } from '@/lib/db';
import { sniffPhoto, stripPhotoMetadata, PHOTO_MIME } from '@/lib/media/photo-meta';

// One photo of a report of comunicación (04/12/2026). The phone already compressed it and took out its metadata
// (compressImage); the server checks the first bytes and strips again (stripPhotoMetadata) before keeping it. RLS
// decides: only the report's author, the same day.
const MAX = 4 * 1024 * 1024;
const UUID = /^[0-9a-f-]{36}$/i;

export async function POST(req: NextRequest) {
  const s = await getSession();
  if (!s || !s.mfaOk) return NextResponse.json({ error: 'Entra de nuevo.' }, { status: 401 });
  const form = await req.formData().catch(() => null);
  const reportId = String(form?.get('reportId') ?? '');
  const file = form?.get('file');
  if (!UUID.test(reportId) || !(file instanceof Blob)) return NextResponse.json({ error: 'Falta la foto.' }, { status: 400 });
  if (file.size > MAX) return NextResponse.json({ error: 'La foto pesa más de 4 MB.' }, { status: 413 });
  const raw = new Uint8Array(await file.arrayBuffer());
  const kind = sniffPhoto(raw);
  if (!kind || kind === 'heif') return NextResponse.json({ error: 'Envía una foto JPG, PNG o WebP.' }, { status: 415 });
  const clean = stripPhotoMetadata(kind, raw);
  if (!clean) return NextResponse.json({ error: 'Esta foto no se pudo limpiar. Pásala a JPG.' }, { status: 415 });
  const position = Number(form?.get('position') ?? 0) || 0;
  try {
    const row = await withUser(s.claims, (sql) =>
      sql.one<{ id: string }>(
        `insert into public.comms_report_photos (report_id, mime, bytes, width, height, position) values ($1, $2, $3, $4, $5, $6) returning id`,
        [reportId, PHOTO_MIME[kind], clean.bytes, clean.width || null, clean.height || null, position],
      ),
    );
    return NextResponse.json({ id: row!.id });
  } catch {
    return NextResponse.json({ error: 'No se pudo guardar la foto en este reporte.' }, { status: 403 });
  }
}
