import { PUBLIC_STATE, PUBLIC_STATES, type PublicState } from '@/lib/participation/mailboxes';
import { cn } from './cn';

// The three public states of a road report (decision 11), never told by colour alone: each has a shape and a glyph, the
// same chip in legends, tags, the home's figures and (package B) the map's markers. Recibido = a hollow square with «•»;
// En camino = ochre with a hatch and «→»; Arreglado = solid deep olive with «✓». The swatch is decoration (the label
// says the state); its colours are the web's st-* roles (tests/unit/web-token-pairs.ts checks them under colour-vision
// simulations).

const SWATCH = {
  hollow: 'bg-w-st-rec-fill text-w-st-rec-on',
  hatched: 'bg-w-st-way-fill text-w-st-way-on bg-[repeating-linear-gradient(135deg,transparent_0_3px,var(--w-st-way-on)_3px_4px)] bg-blend-normal',
  solid: 'bg-w-st-fix-fill text-w-st-fix-on',
} as const;

export function StateSwatch({ state, className }: { state: PublicState; className?: string }) {
  const s = PUBLIC_STATE[state];
  return (
    <span
      aria-hidden
      data-shape={s.shape}
      className={cn('inline-grid h-6 w-6 shrink-0 place-items-center border border-w-st-edge text-[13px] leading-none font-semibold', SWATCH[s.shape], className)}
    >
      <span className={s.shape === 'hatched' ? 'bg-w-st-way-fill px-px' : undefined}>{s.glyph}</span>
    </span>
  );
}

/** The chip: the swatch and the state's name (and, when given, how many). */
export function StateChip({ state, count, className }: { state: PublicState; count?: string; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 text-sm font-semibold', className)}>
      <StateSwatch state={state} />
      <span>
        {PUBLIC_STATE[state].label}
        {count !== undefined ? <span className="font-medium"> · {count}</span> : null}
      </span>
    </span>
  );
}

/** The legend, in the one order: Recibido · En camino · Arreglado. */
export function StateLegend({ className }: { className?: string }) {
  return (
    <ul aria-label="Estados" className={cn('flex flex-wrap gap-x-6 gap-y-2', className)}>
      {PUBLIC_STATES.map((s) => (
        <li key={s}>
          <StateChip state={s} />
        </li>
      ))}
    </ul>
  );
}
