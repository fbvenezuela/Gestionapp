import type { Block } from '@/lib/web/blocks';
import type { FrozenMedia } from '@/lib/web/public';
import type { Site } from '@/lib/web/site-settings';
import { homeRoadFigures, roadCounts, roadNumbersShown, roadSentence, ROAD_MAP_PATH, type HomeRoadFigures } from '@/lib/web/home-road';
import { cn } from './cn';
import { DoorLink } from './door-link';
import { DoorExtras, Doors } from './doors';
import { MediaImage } from './media';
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
    <section aria-labelledby="portada-titulo" className="w-on-deep bg-w-deep text-w-on-deep">
      <div className={cn('w-wrap pb-10 pt-6 sm:pt-10 lg:pb-16 lg:pt-14', photo ? 'lg:grid lg:grid-cols-12 lg:gap-x-12' : '')}>
        <div className={photo ? 'lg:col-span-8' : undefined}>
          <h1 id="portada-titulo" className="text-balance font-display text-w-hero font-normal">
            {site.name}
          </h1>
          <p className="mt-2 text-w-lead text-w-on-deep-2">{site.title}</p>
          {site.slogan ? <p className="mt-2 hidden max-w-2xl text-w-lead text-w-on-deep lg:block">{site.slogan}</p> : null}
          <Doors tone="deep" panels className="mt-6 lg:mt-12" />
          <DoorExtras tone="deep" className="mt-3" />
        </div>
        {photo ? (
          <div className="hidden lg:col-span-4 lg:block">
            <MediaImage media={photo} sizes="(min-width: 1344px) 400px, 30vw" className="aspect-[3/4] w-full" eager />
          </div>
        ) : null}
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
