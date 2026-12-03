import { Fragment, type ReactNode } from 'react';
import { CalendarClockIcon, CircleCheckIcon, InfoIcon, MapPinIcon } from '../icons';
import type { AttendedItem, WebItem } from '@/lib/web/cache';
import { indicatorShown, noticeActive, NOTICE_CATEGORIES } from '@/lib/web/schema';
import { REQUEST_TYPE_LABEL, type RequestType } from '@/lib/participation/input';
import { fmtDay, fmtMoment, fmtNumber } from '@/lib/web/format';
import { ATTENTION } from '@/lib/web/links';
import { cn } from '../cn';
import type { MuniNames } from '../cards';
import { Time } from '../cards';
import { RichText } from '../rich-text';
import { Badge, cardClass, SafeLink, WebLink } from '../ui';

// The synchronous views of the blocks that read data (the async blocks fetch, these draw; tests render these with fake
// items). Rules of design §3 live here: an indicator shows ONLY with its source, a notice ONLY while it applies (with
// when it was updated and until when), an attended case carries no data of any person (the database publishes only the
// anonymized summary: a name only with consent, else initials; a denuncia only as «denuncia atendida en …»).

/** The list behind a figure that the platform counts by itself (the brief: «al tocarlos, la lista»); a figure written by
 * hand has no list of its own on the site, so it links nowhere. */
export function indicatorListHref(computedFrom: WebItem<'indicator'>['data']['computedFrom']): string | null {
  if (computedFrom === 'projects_concluded') return '/gestion?estado=concluido';
  if (computedFrom === 'attended_requests') return ATTENTION.attended;
  return null;
}

export function IndicatorsView({ items }: { items: WebItem<'indicator'>[] }) {
  const shown = items.filter((i) => indicatorShown(i.data));
  if (!shown.length) return null;
  return (
    <ul className="grid border-t border-w-rule sm:grid-cols-2 lg:grid-cols-4">
      {shown.map((i) => {
        const d = i.data;
        const list = indicatorListHref(d.computedFrom);
        return (
          <li key={i.id} className="flex flex-col gap-2 border-b border-w-rule py-6 sm:pr-6 lg:border-b-0 lg:border-l lg:px-6 lg:first:border-l-0 lg:first:pl-0">
            <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-w-ink">
              <span className="font-display text-w-num font-normal tabular">{fmtNumber(d.value)}</span>
              {d.unit ? <span className="text-lg font-medium leading-tight">{d.unit}</span> : null}
            </p>
            <p className="text-lg font-semibold leading-snug text-w-ink">{d.title}</p>
            {list ? (
              <WebLink href={list} className="inline-flex min-h-11 w-fit items-center font-semibold text-w-olive-ink underline decoration-1 underline-offset-4 hover:decoration-2">
                Ver la lista<span className="sr-only">: {d.title}</span>
              </WebLink>
            ) : null}
            <p className="mt-auto text-sm leading-relaxed text-w-ink-2">
              Fuente: {d.source!.url ? <SafeLink href={d.source!.url} className="underline underline-offset-4">{d.source!.label}</SafeLink> : d.source!.label}
              {d.asOf ? <> · al {fmtDay(d.asOf)}</> : null}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

export function NoticesView({ items, munis, now = new Date() }: { items: WebItem<'notice'>[]; munis: MuniNames; now?: Date }) {
  const active = items.filter((n) => noticeActive(n.data, now));
  if (!active.length) return null;
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {active.map((n) => {
        const d = n.data;
        const places = d.municipalityIds.map((id) => munis.get(id)).filter(Boolean);
        return (
          <li key={n.id} className={cn(cardClass, 'flex flex-col gap-3 border-l-2 border-l-w-mark p-6')}>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="warn">{NOTICE_CATEGORIES[d.category]}</Badge>
              <span className="inline-flex items-center gap-1 text-sm text-w-ink-2">
                <MapPinIcon className="h-4 w-4 shrink-0" />
                {places.length ? places.join(', ') : 'Todo el estado'}
              </span>
            </div>
            <h3 className="font-display text-[1.375rem] leading-snug font-normal text-w-ink">{d.title}</h3>
            <p className="text-base leading-relaxed text-w-ink">{d.body}</p>
            <div className="mt-auto flex flex-col gap-1 text-sm leading-relaxed text-w-ink-2">
              <p className="flex items-start gap-1.5">
                <CalendarClockIcon className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Actualizado el <time dateTime={d.updatedAt}>{fmtMoment(d.updatedAt)}</time>
                </span>
              </p>
              <p className="pl-[22px]">
                {d.expiresAt ? (
                  <>
                    Vigente hasta el <time dateTime={d.expiresAt}>{fmtMoment(d.expiresAt)}</time>
                  </>
                ) : (
                  'Sin fecha de fin'
                )}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function FaqView({ items, preview = false }: { items: WebItem<'faq'>[]; preview?: boolean }) {
  if (!items.length) return null;
  const sorted = [...items].sort((a, b) => (a.data.order ?? 1000) - (b.data.order ?? 1000) || a.data.title.localeCompare(b.data.title, 'es'));
  return (
    <ul className="divide-y divide-w-rule border-y border-w-rule">
      {sorted.map((f) => (
        <li key={f.id}>
          <details className="group">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg font-semibold text-w-ink [&::-webkit-details-marker]:hidden">
              {f.data.title}
              <span className="grid h-8 w-8 shrink-0 place-items-center border border-w-rule text-xl text-w-olive-ink transition-transform motion-safe:group-open:rotate-45" aria-hidden>
                +
              </span>
            </summary>
            <div className="pb-5">
              <RichText nodes={f.data.answer} className="text-base sm:text-[17px]" preview={preview} />
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}

export type Names = { munis: MuniNames; categories: ReadonlyMap<string, string> };

function attendedLine(a: AttendedItem, muni: string | null | undefined): ReactNode[] {
  const parts: ReactNode[] = [];
  if (a.displayName) parts.push(<span className="font-semibold text-w-ink">{a.displayName}</span>);
  if (muni) parts.push(muni);
  if (a.resolvedOn) {
    parts.push(
      <>
        Resuelta el <Time day={a.resolvedOn} />
      </>,
    );
  }
  return parts;
}

export function AttendedView({ items, names }: { items: AttendedItem[]; names: Names }) {
  return (
    <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {items.map((a) => {
        const muni = a.municipalityId ? names.munis.get(a.municipalityId) : null;
        const category = a.categoryId ? names.categories.get(a.categoryId) : null;
        const type = (REQUEST_TYPE_LABEL as Record<string, string>)[a.type as RequestType] ?? 'Solicitud';
        return (
          <li key={a.id} className={cn(cardClass, 'flex flex-col gap-3 p-6')}>
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-w-olive-ink">
              <CircleCheckIcon className="h-5 w-5" /> Atendida · {type}
              {category ? ` · ${category}` : ''}
            </p>
            <p className="text-lg leading-relaxed text-w-ink">{a.summary}</p>
            {/* Who (only with consent, else initials), where and when, in one line as on /atencion/atendido. */}
            <p className="mt-auto text-sm text-w-ink-2">
              {attendedLine(a, muni).map((part, i) => (
                <Fragment key={i}>
                  {i ? ' · ' : null}
                  {part}
                </Fragment>
              ))}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

/** A small «this is invented» line for the demo's figures. */
export function DemoNote({ show, children }: { show: boolean; children: React.ReactNode }) {
  if (!show) return null;
  return (
    <p className="mt-4 inline-flex items-start gap-2 text-sm text-w-ink-2">
      <InfoIcon className="mt-0.5 h-4 w-4 shrink-0" />
      {children}
    </p>
  );
}
