import { ArrowRightIcon } from '../icons';
import { safeHref } from '@/lib/web/blocks';
import { cn } from '../cn';
import { Figure, MediaImage, photoOf } from '../media';
import { isPendingText, PendingSlot, publicNodes, RichText } from '../rich-text';
import { Band, buttonClass, PageIntro, SectionHead, WebLink, type ButtonVariant } from '../ui';
import type { BlockContext, BlockData } from './types';

// The blocks that need nothing but their own data (synchronous, so the tests render them directly): hero, text, photo,
// gallery and call to action, in the new look (03/12/2026): the hero is the page's opening on the deep olive with its
// photo untinted in its own frame; the others are bands of the page with the section's grammar. Text is escaped by
// React; links pass safeHref; photos come only from what the page froze. A short text that is still the editors' «por
// completar» (the starting pages say so in words, D-95) is never shown as if it were the message: the public site leaves
// it out, the administrator's preview shows it as the empty slot it is.

export { isPendingText };

/** A button to wherever an editor pointed (safeHref again here: a link that does not pass is not drawn). */
export function SafeButton({ href, label, variant = 'olive' }: { href: string; label: string; variant?: ButtonVariant }) {
  const ok = safeHref.safeParse(href);
  if (!ok.success) return null;
  const cls = buttonClass(variant, 'lg');
  const inner = (
    <>
      {label} <ArrowRightIcon className="h-5 w-5" />
    </>
  );
  return ok.data.startsWith('/') ? (
    <WebLink href={ok.data} className={cls}>
      {inner}
    </WebLink>
  ) : (
    <a href={ok.data} className={cls} rel="noopener noreferrer">
      {inner}
    </a>
  );
}

/** The page's opening: its title (the page's h1 when it comes first), a short text and the photo in its own frame. Without
 * a photo the public site gives the words the whole width (the preview keeps the photo's frame with its placeholder). */
export function HeroBlock({ data, ctx }: { data: BlockData<'hero'>; ctx: BlockContext }) {
  const photo = photoOf(ctx.media, data.mediaId);
  const framed = !!photo || !!ctx.preview;
  const pending = !!data.text && isPendingText(data.text);
  return (
    <PageIntro
      as={ctx.heading}
      title={data.title}
      intro={data.text && !pending ? data.text : null}
      photo={
        framed ? (
          <MediaImage
            media={photo}
            sizes="(min-width: 1344px) 520px, (min-width: 1024px) 38vw, 100vw"
            className="aspect-[4/3] lg:aspect-[4/5]"
            eager={ctx.first}
            placeholder={ctx.preview}
          />
        ) : undefined
      }
    >
      {data.text && pending && ctx.preview ? <PendingSlot text={data.text} className="mt-6 max-w-xl" /> : null}
      {data.ctaLabel && data.ctaHref ? (
        <div className="mt-8">
          <SafeButton href={data.ctaHref} label={data.ctaLabel} variant="light" />
        </div>
      ) : null}
    </PageIntro>
  );
}

/** A text of the page. On the public site, a text that is only «por completar» notes (or a title over nothing) is not
 * drawn at all. */
export function TextBlock({ data, ctx }: { data: BlockData<'text'>; ctx: BlockContext }) {
  if (!ctx.preview && !publicNodes(data.content).length) return null;
  return (
    <Band tone={ctx.tone}>
      {data.title ? <SectionHead title={data.title} as={ctx.heading} /> : null}
      <RichText nodes={data.content} preview={ctx.preview} />
    </Band>
  );
}

export function ImageBlock({ data, ctx }: { data: BlockData<'image'>; ctx: BlockContext }) {
  const photo = photoOf(ctx.media, data.mediaId);
  if (!photo && !ctx.preview) return null;
  return (
    <Band tone={ctx.tone} innerClassName={cn(data.wide ? '' : 'max-w-5xl')}>
      <Figure
        media={photo}
        caption={data.caption}
        sizes={data.wide ? '(min-width: 1344px) 1248px, 100vw' : '(min-width: 1024px) 928px, 100vw'}
        frameClass={data.wide ? 'aspect-[16/9]' : 'aspect-[3/2]'}
        preview={ctx.preview}
      />
    </Band>
  );
}

export function GalleryBlock({ data, ctx }: { data: BlockData<'gallery'>; ctx: BlockContext }) {
  // Only the photos the page froze: a gallery is never a grid of empty frames.
  const photos = data.mediaIds.map((id) => photoOf(ctx.media, id)).filter((m) => m !== null);
  if (!photos.length) return null;
  return (
    <Band tone={ctx.tone}>
      {data.title ? <SectionHead title={data.title} as={ctx.heading} /> : null}
      <ul className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-3">
        {photos.map((m, i) => (
          <li key={`${m.key}-${i}`} className={cn(i === 0 && photos.length > 2 ? 'col-span-2 lg:col-span-2 lg:row-span-2' : '')}>
            <Figure
              media={m}
              sizes={i === 0 && photos.length > 2 ? '(min-width: 1024px) 832px, 100vw' : '(min-width: 1024px) 416px, 50vw'}
              frameClass={i === 0 && photos.length > 2 ? 'aspect-[4/3] lg:aspect-square' : 'aspect-square'}
            />
          </li>
        ))}
      </ul>
    </Band>
  );
}

/** A call to action: a band of the deep olive with its title, a line and the button. */
export function CtaBlock({ data, ctx }: { data: BlockData<'cta'>; ctx: BlockContext }) {
  return (
    <Band tone="deep">
      <div className="flex flex-col items-start gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <SectionHead title={data.title} as={ctx.heading} tone="deep" className="mb-0 sm:mb-0" />
          {data.text ? <p className="mt-4 w-measure text-w-lead text-w-on-deep-2">{data.text}</p> : null}
        </div>
        <SafeButton href={data.href} label={data.label} variant="light" />
      </div>
    </Band>
  );
}
