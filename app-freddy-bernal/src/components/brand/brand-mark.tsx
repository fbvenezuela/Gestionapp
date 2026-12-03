import type { BrandIdentity } from '@/lib/web/site-settings';
import { markPicture, type LogoSurface } from '@/lib/brand';

// The client's square mark (decision 15, 03/12/2026): today it is the panel's «FB» tile (the letters of
// config/clients/fb.json «brand.logoText» on the olive), drawn exactly as the panel's layouts draw it; with
// «brand.identity.mark» and its files in public/marca/, the picture instead (the white version on a dark background).
// The panel's layouts keep their own tile until the client sends the files: swapping it for this one is a one-line
// change there, and the same pixels while identity is null.

export function BrandMark({
  identity,
  letters,
  label,
  size = 'md',
  surface = 'auto',
}: {
  identity: BrandIdentity | null;
  letters: string;
  /** The client's name, for the picture's alternative text. */
  label: string;
  size?: 'md' | 'lg';
  surface?: LogoSurface;
}) {
  const pic = markPicture(identity, surface);
  const box = size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  if (pic) {
    return (
      <picture className={`grid ${box} place-items-center`}>
        {pic.darkSrcSet ? <source media="(prefers-color-scheme: dark)" srcSet={pic.darkSrcSet} /> : null}
        {/* eslint-disable-next-line @next/next/no-img-element -- a small static file of public/marca, at its own size */}
        <img src={pic.src} srcSet={pic.srcSet} width={pic.width} height={pic.height} alt={label} className="max-h-full max-w-full" />
      </picture>
    );
  }
  return (
    <span className={`grid ${box} place-items-center rounded-[var(--radius-control)] bg-accent ${size === 'lg' ? 'text-lg ' : ''}font-bold text-on-accent`}>{letters}</span>
  );
}
