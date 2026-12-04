import { DOOR_MAILBOXES, MAILBOX_HINT, MAILBOX_NAME, OTHER_PROCEDURES, OTHER_PROCEDURES_LABEL } from '@/lib/participation/mailboxes';
import { EMERGENCY_NOTICE } from '@/lib/participation/notices';
import { ATTENTION } from '@/lib/web/links';
import { cn } from './cn';
import { DoorLink } from './door-link';
import { InboxIcon, MapPinIcon, ShieldAlertIcon, TriangleAlertIcon } from './icons';
import { WebLink } from './ui';

// The three doors (the brief: «los tres buzones al frente, arriba y grandes, en este orden»), from the one contract
// (src/lib/participation/mailboxes.ts): Buzón de ayudas, Reporte de vías, Buzón de corrupción, each with its one-line
// hint. On a phone they are 72 px rows (the serif name, the hint and an arrow) between hairlines; with `panels`, from
// 1024 px three panels side by side with vertical hairlines. Under them (DoorExtras): the visible rows «Consultar mi
// solicitud», «Reportar otro problema» and «Dejar una acotación», «Otros trámites» folded, and the emergency notice.
// Every door goes to the one neutral address and chooses the mailbox only in the page's memory (door-link.tsx).

type DoorTone = 'deep' | 'paper';

const LINE: Record<DoorTone, string> = { deep: 'border-w-rule-on-deep', paper: 'border-w-rule' };
const HINT: Record<DoorTone, string> = { deep: 'text-w-on-deep-2', paper: 'text-w-ink-2' };
const ARROW: Record<DoorTone, string> = { deep: 'text-w-accent-on-deep', paper: 'text-w-mark' };

const DOOR_ICON = { ayudas: InboxIcon, vias: MapPinIcon, corrupcion: ShieldAlertIcon } as const;

export function Doors({ tone = 'deep', panels = false, cards = false, className }: { tone?: DoorTone; panels?: boolean; cards?: boolean; className?: string }) {
  if (cards) return <DoorCards className={className} />;
  return (
    <ul aria-label="Buzones" className={cn('border-y', LINE[tone], panels ? 'lg:grid lg:grid-cols-3' : '', className)}>
      {DOOR_MAILBOXES.map((id, i) => (
        <li key={id} className={cn(i ? 'border-t' : '', LINE[tone], panels ? (i ? 'lg:border-l lg:border-t-0' : '') : '')}>
          <DoorLink
            door={id}
            className={cn(
              'group flex min-h-[72px] items-center gap-4 py-3',
              panels ? 'lg:h-full lg:min-h-52 lg:flex-col lg:items-start lg:justify-between lg:gap-6 lg:px-8 lg:py-8' : '',
              panels && i === 0 ? 'lg:pl-0' : '',
            )}
          >
            <span className="min-w-0 flex-1">
              <span className="block font-display text-w-h3 font-normal decoration-1 underline-offset-4 group-hover:underline">{MAILBOX_NAME[id]}</span>
              <span className={cn('mt-0.5 block text-sm font-medium leading-snug', panels ? 'lg:mt-3 lg:text-base' : '', HINT[tone])}>{MAILBOX_HINT[id]}</span>
            </span>
            <span aria-hidden className={cn('w-arrow text-2xl transition-transform group-hover:translate-x-1', ARROW[tone])} />
          </DoorLink>
        </li>
      ))}
    </ul>
  );
}

/** «Consultar mi solicitud» and the two other procedures that are rows of their own under the doors. */
export const UNDER_DOORS = [
  { href: ATTENTION.lookup, label: 'Consultar mi solicitud' },
  ...OTHER_PROCEDURES.filter((p) => p.underDoors).map((p) => ({ href: p.href, label: p.label })),
];

/** What follows the doors: the visible rows, «Otros trámites» (a native <details>: it opens with no JavaScript) and the
 * emergency notice, in the one legal text of src/lib/participation/notices.ts. */
export function DoorExtras({ tone = 'deep', className }: { tone?: DoorTone; className?: string }) {
  const deep = tone === 'deep';
  const row = cn('group flex min-h-12 items-center justify-between gap-3 border-b py-2 text-base font-medium', LINE[tone]);
  return (
    <div className={className}>
      <ul className="grid lg:grid-cols-3 lg:gap-x-8">
        {UNDER_DOORS.map((r) => (
          <li key={r.href}>
            <WebLink href={r.href} className={row}>
              <span className="decoration-1 underline-offset-4 group-hover:underline">{r.label}</span>
              <span aria-hidden className={cn('w-arrow', HINT[tone])} />
            </WebLink>
          </li>
        ))}
      </ul>
      <details className="group/otros mt-2">
        <summary
          className={cn(
            'flex min-h-12 cursor-pointer list-none items-center gap-2 text-base font-semibold [&::-webkit-details-marker]:hidden',
            deep ? 'text-w-on-deep' : 'text-w-ink',
          )}
        >
          <span aria-hidden className={cn('inline-block w-4 text-center transition-transform group-open/otros:rotate-90', HINT[tone])}>
            ›
          </span>
          {OTHER_PROCEDURES_LABEL}
        </summary>
        <ul className="pb-2 pl-6">
          {OTHER_PROCEDURES.filter((p) => !p.underDoors).map((p) => (
            <li key={p.href}>
              <WebLink href={p.href} className="inline-flex min-h-11 items-center text-base font-medium underline decoration-1 underline-offset-4 hover:decoration-2">
                {p.label}
              </WebLink>
            </li>
          ))}
        </ul>
      </details>
      <p className={cn('mt-4 flex max-w-3xl items-start gap-2 text-sm leading-relaxed', HINT[tone])}>
        <TriangleAlertIcon className={cn('mt-0.5 h-4 w-4 shrink-0', ARROW[tone])} />
        {EMERGENCY_NOTICE}
      </p>
    </div>
  );
}

/** The home's doors on a phone (04/12/2026, «una presentación más amigable»): three white cards on the photo, each with
 * its icon, name, hint and arrow; from 1024 px the same three panels between hairlines as `Doors panels`. */
function DoorCards({ className }: { className?: string }) {
  return (
    <ul aria-label="Buzones" className={cn('grid gap-3 lg:grid-cols-3 lg:gap-0 lg:border-y lg:border-w-rule-on-deep', className)}>
      {DOOR_MAILBOXES.map((id, i) => {
        const Icon = DOOR_ICON[id];
        return (
          <li key={id} className={cn(i ? 'lg:border-l lg:border-w-rule-on-deep' : '')}>
            <DoorLink
              door={id}
              className={cn(
                'group flex min-h-[84px] items-center gap-4 bg-w-surface px-4 py-4 text-w-ink',
                'lg:h-full lg:min-h-52 lg:flex-col lg:items-start lg:justify-between lg:gap-6 lg:bg-transparent lg:px-8 lg:py-8 lg:text-w-on-deep',
                i === 0 ? 'lg:pl-0' : '',
              )}
            >
              <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center bg-w-deep text-w-on-deep lg:hidden">
                <Icon className="h-6 w-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-w-h3 font-normal leading-tight decoration-1 underline-offset-4 group-hover:underline">{MAILBOX_NAME[id]}</span>
                <span className="mt-1 block text-sm font-medium leading-snug text-w-ink-2 lg:mt-3 lg:text-base lg:text-w-on-deep-2">{MAILBOX_HINT[id]}</span>
              </span>
              <span aria-hidden className="w-arrow text-2xl text-w-accent-ink transition-transform group-hover:translate-x-1 lg:text-w-accent-on-deep" />
            </DoorLink>
          </li>
        );
      })}
    </ul>
  );
}
