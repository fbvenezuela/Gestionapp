import Link from 'next/link';
import { reportLine, type CommsReport } from '@/lib/domain/comms';
import { fmtDateTime } from '@/lib/time';

/** One report in one line: first photo, «Municipio Cárdenas · Entrega… en La Concordia · 45 beneficiados», when. */
export function CommsReportRow({ r, unread }: { r: CommsReport; unread?: boolean }) {
  const photo = r.photo_ids[0];
  return (
    <li>
      <Link href={`/reporte/${r.id}`} className="flex items-center gap-3 rounded-[var(--radius-control)] p-2 hover:bg-surface-2">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/api/reporte/foto/${photo}`} alt="" loading="lazy" className="size-14 shrink-0 rounded-[var(--radius-control)] object-cover" />
        ) : (
          <span aria-hidden className="size-14 shrink-0 rounded-[var(--radius-control)] bg-surface-2" />
        )}
        <span className="min-w-0 flex-1">
          <span className={unread ? 'block font-semibold' : 'block'}>{reportLine(r)}</span>
          <span className="block text-xs text-text-2">{fmtDateTime(r.created_at)}</span>
        </span>
        {unread && <span className="size-2.5 shrink-0 rounded-full bg-accent" aria-label="Sin leer" />}
      </Link>
    </li>
  );
}
