import type { Metadata } from 'next';
import type { Block } from '@/lib/web/blocks';
import { Blocks } from '@/components/web/blocks';
import { HomeFirstBand, HomeRoad, HomeScenery, HomeChannelPhotos, homeBlocks } from '@/components/web/home';
import { JsonLd } from '@/components/web/json-ld';
import { photoOf } from '@/components/web/media';
import { getItem } from '@/lib/web/cache';
import { ogImageFrom } from '@/lib/web/meta';
import { organizationJsonLd, pageMetadata, personJsonLd, siteTitle, websiteJsonLd } from '@/lib/web/seo';
import { getSite, type Site } from '@/lib/web/site';
import { navLabel } from '@/lib/web/site-settings';

// Inicio (the new look, 03/12/2026): first the band of the three mailboxes (the client's name and the site's title,
// the doors in their order, the rows under them, «Otros trámites» and the emergency notice; with the hero block's photo
// on the right from 1024 px), then «Lo reportado y lo arreglado», then the other blocks of the page «inicio» that the
// publisher approved, in the new grammar (indicators, the attended cases, the work, the weekly program, news, opinion,
// the Semanario, notices, channels). The page's hero and participation blocks are what the first band draws now: the
// hero gives it its photo, and neither is drawn again. Static and cached; read again every minute (WEB_REVALIDATE,
// src/lib/web/tags.ts) and at once when something is published.
export const revalidate = 60;

/** While «inicio» is not published: the live sections, nothing invented (the first band draws the name and title). */
function startingBlocks(site: Site): Block[] {
  return [
    { id: 'actualidad', type: 'news', visible: true, data: { title: 'Últimas publicaciones', limit: 4 } },
    { id: 'reporte', type: 'video', visible: true, data: { title: navLabel(site, '/reporte-bernal', site.programName), latestEpisode: true } },
    { id: 'gestion', type: 'projects', visible: true, data: { title: 'Gestión y obras', limit: 3 } },
    { id: 'avisos', type: 'notices', visible: true, data: { title: 'Avisos de servicio' } },
    { id: 'atendido', type: 'attended', visible: true, data: { title: 'Casos atendidos', limit: 3 } },
    { id: 'canales', type: 'channels', visible: true, data: { title: 'Canales oficiales' } },
  ];
}

export async function generateMetadata(): Promise<Metadata> {
  const [site, page] = await Promise.all([getSite(), getItem('page', 'inicio')]);
  const hero = page?.data.blocks.find((b) => b.type === 'hero');
  return pageMetadata(
    {
      title: page?.data.seo?.title || siteTitle(site),
      absolute: true,
      description: page?.data.seo?.description || page?.data.excerpt,
      path: '/',
      image: page ? ogImageFrom(page.media, page.data.seo?.imageId, hero?.type === 'hero' ? hero.data.mediaId : null) : null,
    },
    site,
  );
}

export default async function Home() {
  const [site, page] = await Promise.all([getSite(), getItem('page', 'inicio')]);
  const blocks = page?.data.blocks ?? startingBlocks(site);
  const hero = blocks.find((b) => b.visible && b.type === 'hero');
  const photo = page && hero?.type === 'hero' ? photoOf(page.media, hero.data.mediaId) : null;
  return (
    <>
      <HomeFirstBand site={site} photo={photo} />
      <HomeRoad site={site} />
      <HomeChannelPhotos />
      <HomeScenery />
      <Blocks blocks={homeBlocks(blocks)} site={site} media={page?.media ?? {}} h1FromHero={false} />
      <JsonLd data={[websiteJsonLd(site), personJsonLd(site), organizationJsonLd(site)]} />
    </>
  );
}
