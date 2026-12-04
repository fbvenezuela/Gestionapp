import { notFound } from 'next/navigation';
import { requireRole, db } from '@/lib/auth/session';
import { getCommsReport } from '@/lib/data/comms';
import { ACTIVITY_LABEL, unitName } from '@/lib/domain/comms';
import { PageHeader } from '@/components/ui/page';
import { Card } from '@/components/ui/card';
import { fmtDateTime } from '@/lib/time';

export const metadata = { title: 'Reporte' };

export default async function ReporteDetallePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ enviado?: string }> }) {
  const s = await requireRole('comms_municipal', 'comms_institution', 'social', 'boss', 'admin');
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const reader = s.roles.some((r) => r === 'social' || r === 'boss' || r === 'admin');
  const r = await db(s, async (sql) => {
    const row = await getCommsReport(sql, id);
    // Opening it marks it read for the boss and Redes.
    if (row && reader) await sql.query(`insert into public.comms_report_reads (report_id) values ($1) on conflict do nothing`, [id]);
    return row;
  });
  if (!r) notFound();
  const rows: [string, string][] = [
    ['Tipo', ACTIVITY_LABEL[r.activity_type]],
    ['Fecha', r.activity_date.split('-').reverse().join('/')],
    [r.kind === 'alcaldia' ? 'Comunidad' : 'Lugar', r.place],
    ['Beneficiarios', [r.beneficiaries, r.beneficiaries_count != null ? `(${r.beneficiaries_count.toLocaleString('es-VE')})` : ''].filter(Boolean).join(' ')],
    [r.kind === 'alcaldia' ? 'Entregas, obras o servicios realizados' : 'Entregas o servicios realizados', r.deliveries],
    ['Observaciones', r.notes],
  ];
  return (
    <div className="space-y-4">
      <PageHeader title={r.activity_name} subtitle={unitName(r)} back={{ href: reader ? '/reporte/en-vivo' : '/reporte', label: reader ? 'En vivo' : 'Reporte' }} />
      {sp.enviado === '1' && (
        <p role="status" className="rounded-[var(--radius-control)] bg-ok-soft p-3 text-sm">
          Reporte enviado. Ya lo pueden ver Redes y el jefe.
        </p>
      )}
      <Card solid className="p-4">
        <dl className="space-y-3">
          {rows
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs font-semibold text-text-2">{k}</dt>
                <dd className="whitespace-pre-wrap">{v}</dd>
              </div>
            ))}
        </dl>
        <p className="mt-3 text-xs text-text-2">Enviado {fmtDateTime(r.created_at)}</p>
      </Card>
      {r.photo_ids.length > 0 && (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {r.photo_ids.map((p) => (
            <li key={p}>
              <a href={`/api/reporte/foto/${p}`} target="_blank" rel="noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/reporte/foto/${p}`} alt={`Foto de ${r.activity_name}`} className="aspect-[4/3] w-full rounded-[var(--radius-control)] object-cover" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
