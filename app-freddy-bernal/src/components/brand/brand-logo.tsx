import type { BrandIdentity } from '@/lib/web/site-settings';
import { logoPicture, type LogoSurface } from '@/lib/brand';

// The client's wordmark on the public website (decision 15, 03/12/2026): today's text (the name in the display serif,
// and the office under it when asked) while config/clients/fb.json «brand.identity» has no logo; with the files of
// public/marca/, a <picture> whose white version takes over on a dark background (the footer, or a phone in dark mode).
// Never an invented logo. Server component, plain markup.

export function BrandLogo({
  identity,
  name,
  title,
  surface = 'auto',
  className,
  titleClassName,
}: {
  identity: BrandIdentity | null;
  name: string;
  /** The office under the name (text wordmark only). */
  title?: string;
  surface?: LogoSurface;
  className?: string;
  titleClassName?: string;
}) {
  const pic = logoPicture(identity, surface);
  if (pic) {
    return (
      <picture className={className}>
        {pic.darkSrcSet ? <source media="(prefers-color-scheme: dark)" srcSet={pic.darkSrcSet} /> : null}
        {/* eslint-disable-next-line @next/next/no-img-element -- a small static file of public/marca, at its own size */}
        <img src={pic.src} srcSet={pic.srcSet} width={pic.width} height={pic.height} alt={name} className="block h-10 w-auto max-w-full" />
      </picture>
    );
  }
  return (
    <span className={className ? `flex min-w-0 flex-col justify-center ${className}` : 'flex min-w-0 flex-col justify-center'}>
      <span className="font-display text-[1.375rem] leading-tight font-normal">{name}</span>
      {title ? <span className={titleClassName ?? 'text-[13px] font-medium leading-snug'}>{title}</span> : null}
    </span>
  );
}
