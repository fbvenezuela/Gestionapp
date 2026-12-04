import type { Block } from '@/lib/web/blocks';
import type { FrozenMedia } from '@/lib/web/public';
import type { Site } from '@/lib/web/site-settings';
import { homeRoadFigures, roadCounts, roadNumbersShown, roadSentence, ROAD_MAP_PATH, type HomeRoadFigures } from '@/lib/web/home-road';
import { cn } from './cn';
import { DoorLink } from './door-link';
import { DoorExtras, Doors } from './doors';
import { MediaImage } from './media';
import { SCENERY, type Scenery } from '@/lib/web/scenery';
import { channelPhotos } from '@/lib/web/channel-photos';
import { StateChip } from './state-chip';
import { Band, buttonClass, ButtonLink, SectionHead } from './ui';

// The home's first two bands (the build spec of 03/12/2026, «Home»; the brief: «los tres buzones al frente, en la
// portada, arriba y grandes, en este orden»). The rest of the home is the blocks the publisher approved, in the new
// grammar (src/app/(web)/page.tsx).

/** The first band, on the deep olive: the client's name (the page's h1) and the site's title, then the three doors in
 * their order (72 px rows on a phone: the third one ends inside a 360 × 640 screen; three panels from 1024 px), the
 * visible rows under them, «Otros trámites» and the emergency notice. From 1024 px the real mode's photo sits on the
 * right (columns 9–12), untinted in its own frame; without a photo the doors take the width. Nothing here moves. */
export function HomeFirstBand({ site, photo }: { site: Site; photo: FrozenMedia | null }) {
  return (
    <section aria-labelledby="portada-titulo" className="w-on-deep relative isolate overflow-hidden bg-w-deep text-w-on-deep">
      {/* eslint-disable-next-line @next/next/no-img-element -- a free photo served by Wikimedia (src/lib/web/scenery.ts) */}
      <img src={SCENERY.paramo.src} alt="" aria-hidden="true" className="absolute inset-0 -z-10 h-full w-full object-cover" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-b from-w-deepest/70 via-w-deep/90 to-w-deepest lg:bg-gradient-to-r lg:from-w-deepest lg:via-w-deep/95 lg:to-w-deep/75" />
      <div className="w-wrap pb-10 pt-10 sm:pt-12 lg:grid lg:grid-cols-12 lg:gap-x-12 lg:pb-16 lg:pt-14">
        <div className="lg:col-span-8">
          <h1 id="portada-titulo" className="text-balance font-display text-w-hero font-normal">
            {site.name}
          </h1>
          <p className="mt-2 text-w-lead text-w-on-deep-2">{site.title}</p>
          <p className="mt-6 text-xl font-semibold text-w-on-deep lg:hidden">¿En qué le podemos ayudar hoy?</p>
          {site.slogan ? <p className="mt-2 hidden max-w-2xl text-w-lead text-w-on-deep lg:block">{site.slogan}</p> : null}
          <Doors tone="deep" panels cards className="mt-4 lg:mt-12" />
          <DoorExtras tone="deep" className="mt-3" />
        </div>
        <div className="hidden lg:col-span-4 lg:block">
          {photo ? (
            <MediaImage media={photo} sizes="(min-width: 1344px) 400px, 30vw" className="aspect-[3/4] w-full" eager />
          ) : (
            <SceneryFigure photo={SCENERY.catedralAlta} className="aspect-[3/4]" tone="deep" eager />
          )}
        </div>
      </div>
    </section>
  );
}

/** «Lo reportado y lo arreglado» (eyebrow «Reporte de vías»): with the figures of the last 12 months (src/lib/web/
 * home-road.ts; in the real mode only from 30 reports), a sentence with the totals and three big numerals with the
 * state chips; always «Ver el mapa de vías» and «Reportar una vía» (a door: the road mailbox, chosen in the page's
 * memory only). */
export function HomeRoadView({ figures, demo }: { figures: HomeRoadFigures | null; demo: boolean }) {
  const shown = roadNumbersShown(figures, demo);
  return (
    <Band tone="band" labelledBy="lo-reportado">
      <SectionHead id="lo-reportado" eyebrow="Reporte de vías" title="Lo reportado y lo arreglado" />
      {shown ? (
        <>
          <p className="w-measure text-w-lead text-w-ink">{roadSentence(figures)}</p>
          <ul className="mt-8 grid border-t border-w-rule sm:grid-cols-3">
            {roadCounts(figures).map(({ state, count }, i) => (
              <li key={state} className={cn('flex flex-col gap-3 border-b border-w-rule py-6 sm:border-b-0 sm:px-6', i ? 'sm:border-l' : 'sm:pl-0')}>
                <span className="font-display text-w-num font-normal tabular text-w-ink">{count}</span>
                <StateChip state={state} className="text-w-ink" />
              </li>
            ))}
          </ul>
        </>
      ) : null}
      <div className={cn('flex flex-wrap gap-3', shown ? 'mt-10' : '')}>
        <ButtonLink href={ROAD_MAP_PATH} variant="olive">
          Ver el mapa de vías
        </ButtonLink>
        <DoorLink door="vias" className={buttonClass('outline')}>
          Reportar una vía
        </DoorLink>
      </div>
    </Band>
  );
}

/** The home's blocks under its first two bands: all but the hero and the participation accesses (the first band draws
 * them: the hero gives it its photo). */
export function homeBlocks(blocks: Block[]): Block[] {
  return blocks.filter((b) => b.type !== 'hero' && b.type !== 'participation');
}

export async function HomeRoad({ site }: { site: Site }) {
  return <HomeRoadView figures={await homeRoadFigures()} demo={site.demo} />;
}

/** One credited photo of the Táchira (src/lib/web/scenery.ts): the picture in its frame, the place and its credit. */
export function SceneryFigure({ photo, className, tone = 'light', eager = false }: { photo: Scenery; className?: string; tone?: 'light' | 'deep'; eager?: boolean }) {
  return (
    <figure>
      {/* eslint-disable-next-line @next/next/no-img-element -- a free photo served by Wikimedia */}
      <img src={photo.src} alt={photo.alt} loading={eager ? 'eager' : 'lazy'} decoding="async" className={cn('w-full object-cover', className)} />
      <figcaption className={cn('mt-2 text-sm', tone === 'deep' ? 'text-w-on-deep-2' : 'text-w-ink-2')}>
        <span className={cn('font-semibold', tone === 'deep' ? 'text-w-on-deep' : 'text-w-ink')}>{photo.caption}</span>
        {' · '}
        <a href={photo.href} rel="noopener noreferrer" target="_blank" className="underline underline-offset-2">
          Foto: {photo.credit}, {photo.license}
        </a>
      </figcaption>
    </figure>
  );
}

/** «Nuestro Táchira»: three photos of the state, big and quiet, between the road figures and the published blocks. */
export function HomeScenery() {
  return (
    <Band tone="paper" labelledBy="nuestro-tachira">
      <SectionHead id="nuestro-tachira" eyebrow="El estado" title="Nuestro Táchira" />
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <SceneryFigure photo={SCENERY.catedral} className="aspect-[16/10] lg:aspect-auto lg:h-[28rem]" />
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
          <SceneryFigure photo={SCENERY.porqueras} className="aspect-[16/10] lg:aspect-auto lg:h-[12.4rem]" />
          <SceneryFigure photo={SCENERY.paramo} className="aspect-[16/10] lg:aspect-auto lg:h-[12.4rem]" />
        </div>
      </div>
    </Band>
  );
}

/** «En la calle»: the latest photos of the client's YouTube channel (src/lib/web/channel-photos.ts), each one a link to
 * its video. Nothing when the feed is off or does not answer. */
export async function HomeChannelPhotos() {
  const photos = await channelPhotos(6);
  if (!photos.length) return null;
  return (
    <Band tone="band" labelledBy="en-la-calle">
      <SectionHead id="en-la-calle" eyebrow="Reporte Bernal" title="En la calle" />
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {photos.map((p, i) => (
          <li key={p.id} className={i === 0 ? 'sm:col-span-2 lg:col-span-2 lg:row-span-2' : undefined}>
            <a href={p.href} rel="noopener noreferrer" target="_blank" className="group block">
              {/* eslint-disable-next-line @next/next/no-img-element -- a thumbnail served by YouTube */}
              <img src={i === 0 ? p.src.replace('hqdefault', 'sddefault') : p.src} alt="" loading="lazy" decoding="async" className={cn('aspect-video w-full object-cover', i === 0 ? 'lg:h-full lg:min-h-[24rem]' : '')} />
              <span className="mt-2 block font-semibold text-w-ink underline-offset-4 group-hover:underline">{p.title}</span>
            </a>
          </li>
        ))}
      </ul>
    </Band>
  );
}
