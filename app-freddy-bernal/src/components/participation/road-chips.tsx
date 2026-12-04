import { PUBLIC_STATE, PUBLIC_STATES, type PublicState } from '@/lib/participation/mailboxes';
import { cn } from '@/lib/cn';

// The three public states of a road report (decision 11 of 03/12/2026), never by colour alone: Recibido is a hollow chip
// «•», En camino a hatched one «→», Arreglado a solid one «✓» (PUBLIC_STATE in the contract). The same chip in the
// legend, the table and the map's markers. Square; colours from the tokens.

const HATCH = 'repeating-linear-gradient(135deg, var(--c-warn) 0 3px, var(--c-warn-soft) 3px 6px)';

export function chipClass(s: PublicState): string {
  const shape = PUBLIC_STATE[s].shape;
  return cn(
    'inline-flex min-w-7 items-center justify-center gap-1 whitespace-nowrap border-2 px-1.5 text-sm leading-6',
    shape === 'hollow' && 'border-text bg-surface text-text',
    shape === 'hatched' && 'border-warn text-text',
    shape === 'solid' && 'border-accent bg-accent text-on-accent',
  );
}

export const chipStyle = (s: PublicState) => (PUBLIC_STATE[s].shape === 'hatched' ? { backgroundImage: HATCH } : undefined);

/** One state's chip: the glyph, and the count when given. */
export function StateChip({ state, count, className }: { state: PublicState; count?: number | string; className?: string }) {
  return (
    <span className={cn(chipClass(state), className)} style={chipStyle(state)} data-state={state}>
      <span aria-hidden>{PUBLIC_STATE[state].glyph}</span>
      {count !== undefined ? <span className="tabular-nums">{count}</span> : null}
      <span className="sr-only">{PUBLIC_STATE[state].label}</span>
    </span>
  );
}

/** The legend: each chip with its name. */
export function StateLegend({ className }: { className?: string }) {
  return (
    <ul className={cn('flex flex-wrap gap-x-5 gap-y-2 text-[15px] text-text', className)} aria-label="Estados">
      {PUBLIC_STATES.map((s) => (
        <li key={s} className="flex items-center gap-2">
          <span className={chipClass(s)} style={chipStyle(s)} aria-hidden>
            {PUBLIC_STATE[s].glyph}
          </span>
          {PUBLIC_STATE[s].label}
        </li>
      ))}
    </ul>
  );
}
