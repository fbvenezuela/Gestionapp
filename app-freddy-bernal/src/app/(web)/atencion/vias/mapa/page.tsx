import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { ArrowRight } from 'lucide-react';
import { DEFAULT_ROAD_PERIOD, ROAD_PERIODS, isRoadPeriod, loadRoadMap, type RoadPeriod } from '@/lib/web/road-map';
import { PUBLIC_STATE, PUBLIC_STATES } from '@/lib/participation/mailboxes';
import { Band, buttonStyle } from '@/components/participation/kit';
import { StateChip, StateLegend } from '@/components/participation/road-chips';
import { MailboxDoorLink, RoadMap } from '@/components/participation/road-map-loader';
import { cn } from '@/lib/cn';

export const metadata: Metadata = {
  title: 'Mapa de vías',
  description: 'Lo reportado y lo arreglado en las vías del estado, por zonas. Sin datos de nadie.',
  alternates: { canonical: '/atencion/vias/mapa' },
};

const fmt = (n: number) => new Intl.NumberFormat('es-VE').format(n);

// The public road map (decisions 10 and 11 of 03/12/2026), read as anon: the cells of 0.01° with 3 or more Reporte de
// vías cases (the map, with JavaScript) and the table «Por municipio» (always, without JavaScript too), for the period
// of the address (?periodo=30d|12m|todo). Never a code, a text, a photo, a contact, an exact point or an exact time.
export default async function RoadMapPage({ searchParams }: { searchParams: Promise<{ periodo?: string | string[] }> }) {
  await connection();
  const sp = await searchParams;
  const period: RoadPeriod = isRoadPeriod(sp.periodo) ? sp.periodo : DEFAULT_ROAD_PERIOD;
  const map = await loadRoadMap(period);
  const t = map.totals;
  const total = t.recibido + t.enCamino + t.arreglado;
  const label = ROAD_PERIODS.find((p) => p.id === period)!.label;

  return (
    <div className="w-full bg-ivory text-text">
      <Band className="pb-6">
        <header className="flex max-w-3xl flex-col gap-4">
          <p className="text-sm uppercase tracking-[0.08em] text-accent-ink">Reporte de vías</p>
          <h1 className="text-[2rem] leading-[1.1] tracking-tight text-text sm:text-5xl">Mapa de vías</h1>
          <p className="text-lg leading-relaxed text-text-2">
            Lo reportado y lo arreglado en las vías, por zonas de cerca de un kilómetro. Una zona sale en el mapa cuando tiene tres reportes o más; los
            demás cuentan en la tabla por municipio. Nunca se muestra un punto exacto, un texto, una foto ni datos de nadie.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <MailboxDoorLink mailbox="vias" className={buttonStyle({ tone: 'action', size: 'md' })}>
              Reportar una vía <ArrowRight className="h-5 w-5" aria-hidden />
            </MailboxDoorLink>
          </div>
        </header>
      </Band>
      <Band className="py-0 sm:py-0">
        <nav aria-label="Período" className="flex flex-wrap gap-2" data-periods>
          {ROAD_PERIODS.map((p) => (
            <Link
              key={p.id}
              href={p.id === DEFAULT_ROAD_PERIOD ? '/atencion/vias/mapa' : `/atencion/vias/mapa?periodo=${p.id}`}
              aria-current={p.id === period ? 'page' : undefined}
              className={cn('inline-flex min-h-11 items-center border px-4 text-[15px]', p.id === period ? 'border-text bg-text text-ivory' : 'border-border bg-surface text-text hover:border-text')}
            >
              {p.label}
            </Link>
          ))}
        </nav>
        <p className="mt-4 text-[17px] text-text" data-total>
          {label}: {fmt(total)} {total === 1 ? 'reporte' : 'reportes'}. {PUBLIC_STATE.recibido.label}: {fmt(t.recibido)} · {PUBLIC_STATE.en_camino.label}:{' '}
          {fmt(t.enCamino)} · {PUBLIC_STATE.arreglado.label}: {fmt(t.arreglado)}
        </p>
        <StateLegend className="mt-4" />
        <div className="js-only mt-6">
          <RoadMap cells={map.cells} />
        </div>
        <noscript>
          <style>{'.js-only{display:none!important}'}</style>
        </noscript>
      </Band>
      <Band aria-labelledby="por-municipio">
        <h2 id="por-municipio" className="text-2xl leading-tight text-text sm:text-3xl">
          Por municipio
        </h2>
        {map.municipalities.length ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[20rem] border-collapse text-left text-[15px]" data-municipalities>
              <caption className="sr-only">
                Reportes de vías por municipio y estado, {label.toLowerCase()}
              </caption>
              <thead>
                <tr className="border-b-2 border-text">
                  <th scope="col" className="py-2 pr-3 font-semibold">
                    Municipio
                  </th>
                  {PUBLIC_STATES.map((s) => (
                    <th key={s} scope="col" className="px-2 py-2 text-right font-semibold">
                      <span className="inline-flex items-center gap-1.5">
                        <StateChip state={s} />
                        <span className="hidden sm:inline">{PUBLIC_STATE[s].label}</span>
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {map.municipalities.map((m) => (
                  <tr key={m.id} className="border-b border-border">
                    <th scope="row" className="py-2 pr-3 font-normal">
                      {m.name}
                    </th>
                    <td className="px-2 py-2 text-right tabular-nums">{fmt(m.recibido)}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{fmt(m.enCamino)}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{fmt(m.arreglado)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-4 text-[17px] text-text-2">Todavía no hay reportes de vías en este período.</p>
        )}
        <p className="mt-6 text-[15px] leading-relaxed text-text-2">
          Un reporte cuenta cuando el personal lo revisó o dos días después de llegar. «Arreglado» es lo que el personal dio por resuelto o lo que tiene
          su foto del después. Mapa: © OpenStreetMap.
        </p>
      </Band>
    </div>
  );
}
