import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import { safeHref } from '@/lib/web/blocks';
import { cn } from './cn';
import { ArrowRightIcon, ExternalLinkIcon } from './icons';

// The public website's small pieces (the new look, 03/12/2026): square and flat (only controls get the 2 px corner; no
// shadow, glass or blur), deep olives as the dominant family and orange in small doses, one grammar for every section
// (■ orange mark, an eyebrow only when it adds information, a serif H2 of at most two lines, then the content),
// full-width bands that alternate (paper, light band, deep olive) and a lot of air (content 1,344 px, gutters
// clamp(16px, 4vw, 48px), sections 56–112 px, text 68ch). Colours only from the web's tokens (w-*). Server components:
// no JavaScript reaches the phone for them.

/** A link inside the site with no prefetching: a page with forty links does not download forty pages on a slow
 * connection (the next one loads when tapped). */
export function WebLink({ prefetch, ...props }: ComponentProps<typeof Link>) {
  return <Link prefetch={prefetch ?? false} {...props} />;
}

/** A link from content: only https, http, mailto or a path of this site (safeHref); anything else is plain text. */
export function SafeLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  const ok = safeHref.safeParse(href);
  if (!ok.success) return <span className={className}>{children}</span>;
  const to = ok.data;
  if (to.startsWith('/')) return <WebLink href={to} className={className}>{children}</WebLink>;
  return (
    <a href={to} className={className} rel="noopener noreferrer">
      {children}
    </a>
  );
}

/** The content's width (1,344 px) with the web's gutters. */
export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('w-wrap', className)}>{children}</div>;
}

export type Tone = 'paper' | 'band' | 'surface' | 'deep' | 'deepest';

const TONE: Record<Tone, string> = {
  paper: 'bg-w-paper text-w-ink',
  band: 'bg-w-band text-w-ink',
  surface: 'bg-w-surface text-w-ink',
  // .w-on-deep turns the focus ring yellow inside (globals.css).
  deep: 'w-on-deep bg-w-deep text-w-on-deep',
  deepest: 'w-on-deep bg-w-deepest text-w-on-deep',
};

export const onDeep = (tone: Tone) => tone === 'deep' || tone === 'deepest';

/** A full-width band of the page: its colour, the section's height and the content's width. `reveal` (the default)
 * lets it fade up once when it first enters from below the first screen (src/components/web/reveal.tsx). */
export function Band({
  tone = 'paper',
  as: Tag = 'section',
  className,
  innerClassName,
  labelledBy,
  label,
  reveal = true,
  children,
}: {
  tone?: Tone;
  as?: 'section' | 'div' | 'aside';
  className?: string;
  innerClassName?: string;
  labelledBy?: string;
  label?: string;
  reveal?: boolean;
  children: ReactNode;
}) {
  return (
    <Tag aria-labelledby={labelledBy} aria-label={label} data-w-block={reveal ? '' : undefined} className={cn('w-section', TONE[tone], className)}>
      <div className={cn('w-wrap', innerClassName)}>{children}</div>
    </Tag>
  );
}

/** The ■ of a section: orange, small, never text. */
export function Mark({ className }: { className?: string }) {
  return <span aria-hidden className={cn('inline-block h-3 w-3 shrink-0 bg-w-mark', className)} />;
}

/** The eyebrow: capitals with letter spacing, olive on light and a lighter olive on the deep bands. */
export function Eyebrow({ className, tone = 'paper', children }: { className?: string; tone?: Tone; children: ReactNode }) {
  return (
    <p className={cn('text-w-eyebrow font-semibold uppercase tracking-[0.12em]', onDeep(tone) ? 'text-w-on-deep-2' : 'text-w-olive-ink', className)}>{children}</p>
  );
}

export { bandBoxClass, boxClass, cardClass } from './surfaces';

/** Underlined text link in the content's colour, with room to tap. */
export const textLinkClass = 'font-semibold text-w-olive-ink underline decoration-1 underline-offset-4 hover:decoration-2';
/** The same on the deep olive bands. */
export const textLinkOnDeepClass = 'font-semibold text-w-on-deep underline decoration-1 underline-offset-4 hover:decoration-2';

const BUTTON = {
  // The accent fill: one per screen (the «Buzones» button); its text is the ink (on-accent).
  action: 'bg-w-accent text-w-on-accent hover:bg-w-mark',
  // The deep olive fill: the usual primary action.
  olive: 'bg-w-deep text-w-on-deep hover:bg-w-deep-hover',
  outline: 'border border-w-ink bg-transparent text-w-ink hover:bg-w-band',
  ghost: 'text-w-ink underline decoration-1 underline-offset-4 hover:decoration-2',
  // On the deep olive bands.
  light: 'border border-w-on-deep bg-transparent text-w-on-deep hover:bg-w-deep-hover',
} as const;

export type ButtonVariant = keyof typeof BUTTON;

export function buttonClass(variant: ButtonVariant = 'olive', size: 'md' | 'lg' | 'sm' = 'md') {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-w-control text-center font-semibold leading-tight transition-colors',
    size === 'lg' ? 'min-h-14 px-7 text-lg' : size === 'sm' ? 'min-h-11 px-4 text-[15px]' : 'min-h-12 px-5 text-base',
    BUTTON[variant],
  );
}

export function ButtonLink({
  href,
  variant = 'olive',
  size = 'md',
  className,
  children,
}: {
  href: string;
  variant?: ButtonVariant;
  size?: 'md' | 'lg' | 'sm';
  className?: string;
  children: ReactNode;
}) {
  return (
    <WebLink href={href} className={cn(buttonClass(variant, size), className)}>
      {children}
    </WebLink>
  );
}

const BADGE = {
  neutral: 'border-w-rule bg-w-surface text-w-ink',
  olive: 'border-w-band bg-w-band text-w-olive-ink',
  ok: 'border-w-olive-ink bg-w-surface text-w-olive-ink',
  warn: 'border-w-accent-ink bg-w-surface text-w-accent-ink',
  action: 'border-w-accent bg-w-accent text-w-on-accent',
} as const;

/** A square label (a state, a category). */
export function Badge({ tone = 'neutral', className, children }: { tone?: keyof typeof BADGE; className?: string; children: ReactNode }) {
  return <span className={cn('inline-flex items-center border px-2.5 py-0.5 text-sm font-semibold', BADGE[tone], className)}>{children}</span>;
}

/** The section's grammar (the same everywhere): the ■ mark and, only when it adds information, an eyebrow; a serif H2
 * of at most two lines; an optional lead; on the right, a «see everything» link. `tone` follows the band it sits on. */
export function SectionHead({
  title,
  as: Tag = 'h2',
  id,
  eyebrow,
  more,
  intro,
  tone = 'paper',
  className,
}: {
  title: string;
  as?: 'h1' | 'h2';
  id?: string;
  eyebrow?: string;
  more?: { href: string; label: string };
  intro?: string;
  tone?: Tone;
  className?: string;
}) {
  const deep = onDeep(tone);
  return (
    <div className={cn('mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 sm:mb-12', className)}>
      <div className="max-w-3xl">
        <div className="flex items-center gap-3">
          <Mark />
          {eyebrow ? <Eyebrow tone={tone}>{eyebrow}</Eyebrow> : null}
        </div>
        <Tag
          id={id}
          className={cn('mt-4 max-w-[24ch] text-balance font-display font-normal', Tag === 'h1' ? 'text-w-h1' : 'text-w-h2', deep ? 'text-w-on-deep' : 'text-w-ink')}
        >
          {title}
        </Tag>
        {intro ? <p className={cn('mt-4 w-measure text-w-lead', deep ? 'text-w-on-deep-2' : 'text-w-ink-2')}>{intro}</p> : null}
      </div>
      {more ? (
        <WebLink href={more.href} className={cn(deep ? textLinkOnDeepClass : textLinkClass, 'inline-flex min-h-11 items-center gap-2')}>
          {more.label}
          <ArrowRightIcon className="h-4 w-4 shrink-0" />
        </WebLink>
      ) : null}
    </div>
  );
}

/** The name the pages and blocks already use for the section's heading. */
export const SectionHeading = SectionHead;

/** A page's opening (PageHero): the text on the solid deep olive (eyebrow, the serif h1 and an introduction) and, when
 * there is one, the photo untinted in its own frame beside it (below it on a phone). Nothing is ever written on a photo. */
export function PageIntro({
  eyebrow,
  title,
  intro,
  photo,
  as: H = 'h1',
  children,
}: {
  eyebrow?: string;
  title: string;
  intro?: string | null;
  /** The page's photo (a MediaImage), drawn in its own frame. */
  photo?: ReactNode;
  /** h1 (the page's opening, the default) or h2 (a hero block further down a page). */
  as?: 'h1' | 'h2';
  children?: ReactNode;
}) {
  return (
    <section className="w-on-deep bg-w-deep text-w-on-deep">
      <div className={cn('w-wrap grid gap-8 py-12 sm:py-16 lg:py-20', photo ? 'lg:grid-cols-12 lg:items-center lg:gap-12' : '')}>
        <div className={photo ? 'lg:col-span-7' : 'max-w-4xl'}>
          <div className="flex items-center gap-3">
            <Mark />
            {eyebrow ? <Eyebrow tone="deep">{eyebrow}</Eyebrow> : null}
          </div>
          <H className="mt-5 text-balance font-display text-w-h1 font-normal">{title}</H>
          {intro ? <p className="mt-5 w-measure text-w-lead text-w-on-deep-2">{intro}</p> : null}
          {children}
        </div>
        {photo ? <div className="lg:col-span-5">{photo}</div> : null}
      </div>
    </section>
  );
}

export const PageHero = PageIntro;

/** The words of a link to another site and the icon that says so. The icon follows the last word (they never split),
 * so on a phone it is neither alone on a line nor pushed to the far edge. */
export function ExternalText({ text }: { text: string }) {
  const words = text.trim();
  const cut = words.lastIndexOf(' ');
  return (
    <span>
      {cut > 0 ? words.slice(0, cut + 1) : null}
      <span className="whitespace-nowrap">
        {cut > 0 ? words.slice(cut + 1) : words}
        <ExternalLinkIcon className="ml-1 inline-block h-4 w-4 align-[-0.125em]" />
      </span>
    </span>
  );
}
