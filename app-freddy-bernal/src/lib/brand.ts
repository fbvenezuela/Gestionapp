import type { BrandIdentity, LogoFile } from './web/site-settings';

// The logo slot of the client's brand (decision 15 of the build spec, 03/12/2026): config/clients/fb.json
// «brand.identity» is null until the client sends the PNG files and the manual's pages (docs/PENDIENTES.md), and the
// files go in public/marca/ (its README says which). Until then the website shows today's text wordmark and the panel
// its «FB» tile; with the files, a <picture> that swaps to the white version on a dark background. Pure: the components
// (src/components/brand/brand-logo.tsx and brand-mark.tsx) only draw what this decides.

/** The background the logo sits on: always light, always dark (the footer's deepest olive), or the page's own, which
 * follows the phone's light or dark setting. */
export type LogoSurface = 'light' | 'dark' | 'auto';

/** What a <picture> needs: the default image, and the source for a dark phone when it differs. */
export type LogoPicture = {
  src: string;
  srcSet: string;
  width: number;
  height: number;
  /** The white version for a dark phone (`auto` only), as a <source media="(prefers-color-scheme: dark)">. */
  darkSrcSet: string | null;
};

const srcSetOf = (f: LogoFile) => (f.src2x ? `${f.src} 1x, ${f.src2x} 2x` : `${f.src} 1x`);

function pictureOf(base: LogoFile, dark: LogoFile | null, surface: LogoSurface): LogoPicture {
  const main = surface === 'dark' ? (dark ?? base) : base;
  return {
    src: main.src,
    srcSet: srcSetOf(main),
    width: main.width,
    height: main.height,
    darkSrcSet: surface === 'auto' && dark ? srcSetOf(dark) : null,
  };
}

/** The wordmark's picture for this background, or null: today's text wordmark. On a dark background without a white
 * file it stays as text too (a dark logo on the deepest olive would not read). */
export function logoPicture(identity: BrandIdentity | null, surface: LogoSurface): LogoPicture | null {
  const logo = identity?.logo;
  if (!logo) return null;
  const light = logo.primary ?? logo.olive ?? logo.black ?? null;
  const dark = logo.white ?? null;
  if (surface === 'dark') return dark ? pictureOf(dark, dark, 'dark') : null;
  return light ? pictureOf(light, dark, surface) : null;
}

/** The square mark (the panel's tile) for this background, or null: today's «FB» letters. */
export function markPicture(identity: BrandIdentity | null, surface: LogoSurface): LogoPicture | null {
  const mark = identity?.mark;
  if (!mark) return null;
  if (surface === 'dark') return mark.white ? pictureOf(mark.white, mark.white, 'dark') : null;
  return mark.primary ? pictureOf(mark.primary, mark.white, surface) : null;
}
