import Link from 'next/link';
import { requireRole, db } from '@/lib/auth/session';
import { activeInstitutions, listCommsReports } from '@/lib/data/comms';
import { municipalities } from '@/lib/data/common';
import { ACTIVITY_LABEL, ACTIVITY_TYPES, reportLine, summaryText, unitName, type CommsReport } from '@/lib/domain/comms';
import type { PdfLine } from '@/lib/participation/pdf';
import { PageHeader, Stat, EmptyState } from '@/components/ui/page';
import { Card, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/field';
import { SummaryActions } from '@/components/comms/summary-actions';
import { today } from '@/lib/time';

export const metadata = { title: 'Resumen' };

type SP = { dias?: string; desde?: string; hasta?: string; ambito?: string; tipo?: string };
const DAYS = [5, 7, 15, 30] as const;
const ISO = /^\d{4}-\d{2}-\d{2}$/;

// «Resumen» (04/12/2026) for Redes and the boss: a range, alcaldías/instituciones/ambas and a type; the totals, who did
// NOT report, each unit's activities in one line with its photos, a sentence to copy and a PDF.
export default async function ResumenPage({ searchParams }: { searchParams: Promise<SP> }) {
  const s = await requireRole('social', 'boss', 'admin');
  const sp = await searchParams;
  const t0 = today();
  const custom = ISO.test(sp.desde ?? '') && ISO.test(sp.hasta ?? '');
  const days = DAYS.find((d) => String(d) === sp.dias) ?? 7;
  const from = custom ? sp.desde! : t0.minus({ days: days - 1 }).toISODate()!;
  const to = custom ? sp.hasta! : t0.toISODate()!;
  const scope = sp.ambito === 'alcaldias' || sp.ambito === 'instituciones' ? sp.ambito : 'ambas';
  const type = (ACTIVITY_TYPES as readonly string[]).includes(sp.tipo ?? '') ? sp.tipo! : '';

  const { all, munis, insts } = await db(s, async (sql) => ({
    all: await listCommsReports(sql, { from, to, limit: 1000 }),
    munis: await municipalities(sql),
    insts: await activeInstitutions(sql),
  }));
  const list = all.filter(
    (r) => (scope === 'ambas' || (scope === 'alcaldias' ? r.kind === 'alcaldia' : r.kind === 'institucion')) && (!type || r.activity_type === type),
  );
  const byUnit = new Map<string, CommsReport[]>();
  for (const r of [...list].reverse()) {
    const k = unitName(r);
    byUnit.set(k, [...(byUnit.get(k) ?? []), r]);
  }
  const reportedMunis = new Set(list.filter((r) => r.kind === 'alcaldia').map((r) => r.municipality));
  const reportedInsts = new Set(list.filter((r) => r.kind === 'institucion').map((r) => r.institution_id));
  const missingMunis = scope === 'instituciones' ? [] : munis.filter((m) => !reportedMunis.has(m));
  const missingInsts = scope === 'alcaldias' ? [] : insts.filter((i) => !reportedInsts.has(i.id)).map((i) => i.name);
  const beneficiaries = list.reduce((n, r) => n + (r.beneficiaries_count ?? 0), 0);
  const text = summaryText({ from, to, reports: list.length, municipalities: reportedMunis.size, institutions: reportedInsts.size, beneficiaries });

  const lines: PdfLine[] = [
    { text: 'Resumen de actividades', size: 16, bold: true },
    { text, gap: 6 },
    { text: `Reportes: ${list.length} · Beneficiados: ${beneficiaries.toLocaleString('es-VE')} · Unidades que reportaron: ${byUnit.size}`, gap: 6 },
  ];
  for (const [unit, rs] of byUnit) {
    lines.push({ text: unit, bold: true, gap: 10 });
    for (const r of rs) lines.push({ text: `${r.activity_date.slice(8, 10)}/${r.activity_date.slice(5, 7)} · ${reportLine(r)}` });
  }
  if (missingMunis.length) lines.push({ text: `Municipios sin reporte (${missingMunis.length}): ${missingMunis.join(', ')}`, gap: 10 });
  if (missingInsts.length) lines.push({ text: `Instituciones sin reporte (${missingInsts.length}): ${missingInsts.join(', ')}`, gap: 6 });

  const q = (o: Partial<SP>) => {
    const u = new URLSearchParams();
    const m = { ambito: scope === 'ambas' ? undefined : scope, tipo: type || undefined, ...o };
    for (const [k, v] of Object.entries(m)) if (v) u.set(k, v);
    return `/reporte/resumen?${u.toString()}`;
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Resumen" subtitle={`Del ${from.split('-').reverse().join('/')} al ${to.split('-').reverse().join('/')}`} back={{ href: '/reporte', label: 'Reporte' }} />
      <div className="flex flex-wrap gap-2">
        {DAYS.map((d) => (
          <Link
            key={d}
            href={q({ dias: String(d) })}
            aria-current={!custom && d === days ? 'page' : undefined}
            className={`rounded-full border border-border px-3 py-1.5 text-sm ${!custom && d === days ? 'bg-accent text-on-accent' : 'bg-surface'}`}
          >
            {d} días
          </Link>
        ))}
      </div>
      <Card solid className="p-4">
        <form className="grid grid-cols-2 gap-3" action="/reporte/resumen">
          <Field label="Desde" htmlFor="desde">
            <Input id="desde" name="desde" type="date" defaultValue={custom ? from : ''} />
          </Field>
          <Field label="Hasta" htmlFor="hasta">
            <Input id="hasta" name="hasta" type="date" defaultValue={custom ? to : ''} />
          </Field>
          <Field label="Quién" htmlFor="ambito">
            <Select id="ambito" name="ambito" defaultValue={scope}>
              <option value="ambas">Ambas</option>
              <option value="alcaldias">Alcaldías</option>
              <option value="instituciones">Instituciones</option>
            </Select>
          </Field>
          <Field label="Tipo" htmlFor="tipo">
            <Select id="tipo" name="tipo" defaultValue={type}>
              <option value="">Todos</option>
              {ACTIVITY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {ACTIVITY_LABEL[t]}
                </option>
              ))}
            </Select>
          </Field>
          {!custom && <input type="hidden" name="dias" value={String(days)} />}
          <Button type="submit" variant="secondary" className="col-span-2">
            Ver
          </Button>
        </form>
      </Card>

      <div className="grid grid-cols-3 gap-2">
        <Stat label="Reportes" value={list.length} />
        <Stat label="Beneficiados" value={beneficiaries.toLocaleString('es-VE')} />
        <Stat label="Reportaron" value={byUnit.size} />
      </div>

      <Card solid className="space-y-3 p-4">
        <p className="text-lg">{text}</p>
        <SummaryActions text={text} lines={lines} fileName={`resumen-${from}-al-${to}.pdf`} />
      </Card>

      {(missingMunis.length > 0 || missingInsts.length > 0) && (
        <Card solid className="p-4">
          <CardHeader title="No reportaron" />
          {missingMunis.length > 0 && (
            <p className="text-sm">
              <strong>Municipios ({missingMunis.length}):</strong> {missingMunis.join(', ')}
            </p>
          )}
          {missingInsts.length > 0 && (
            <p className="mt-2 text-sm">
              <strong>Instituciones ({missingInsts.length}):</strong> {missingInsts.join(', ')}
            </p>
          )}
        </Card>
      )}

      {byUnit.size === 0 ? (
        <EmptyState title="No hay reportes en ese rango." />
      ) : (
        [...byUnit].map(([unit, rs]) => (
          <Card solid key={unit} className="p-4">
            <CardHeader title={unit} subtitle={`${rs.length} ${rs.length === 1 ? 'actividad' : 'actividades'}`} />
            <ul className="space-y-2">
              {rs.map((r) => (
                <li key={r.id}>
                  <Link href={`/reporte/${r.id}`} className="block hover:underline">
                    {r.activity_date.slice(8, 10)}/{r.activity_date.slice(5, 7)} · {r.activity_name}
                    {r.place ? ` en ${r.place}` : ''}
                    {r.beneficiaries_count != null ? ` · ${r.beneficiaries_count.toLocaleString('es-VE')} beneficiados` : ''}
                  </Link>
                  {r.photo_ids.length > 0 && (
                    <div className="mt-1 flex gap-1">
                      {r.photo_ids.slice(0, 4).map((p) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img key={p} src={`/api/reporte/foto/${p}`} alt="" loading="lazy" className="size-12 rounded object-cover" />
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        ))
      )}
    </div>
  );
}
