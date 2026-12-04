import { NextResponse, type NextRequest } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { withUser } from '@/lib/db';

// A report's photo, only for whoever reads the report (RLS).
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse('No encontrado', { status: 404 });
  const s = await getSession();
  if (!s || !s.mfaOk) return new NextResponse('Entra de nuevo.', { status: 401 });
  const row = await withUser(s.claims, (sql) => sql.one<{ mime: string; bytes: Uint8Array }>(`select mime, bytes from public.comms_report_photos where id = $1`, [id]));
  if (!row) return new NextResponse('No encontrado', { status: 404 });
  return new NextResponse(Buffer.from(row.bytes), { headers: { 'Content-Type': row.mime, 'Cache-Control': 'private, max-age=3600' } });
}
