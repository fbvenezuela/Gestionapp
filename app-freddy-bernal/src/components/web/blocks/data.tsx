import { getAttended, getRequestCategories, getTerritories, itemsByIds, listItems, type WebItem } from '@/lib/web/cache';
import { ATTENTION } from '@/lib/web/links';
import { withQuery } from '@/lib/web/params';
import type { FrozenMedia } from '@/lib/web/public';
import { indicatorShown, noticeActive } from '@/lib/web/schema';
import { cn } from '../cn';
import { DocumentRow, EpisodeMeta, NewsCard, NewsFeature, ProjectCard, type MuniNames } from '../cards';
import { ChannelPills, PendingAccountsNote, orderedChannels } from '../channels';
import { MediaImage, PhotoPlaceholder, photoOf } from '../media';
import { LiteYouTube } from '../lite-youtube';
import { ParticipationActions } from '../participation-actions';
import { Band, ExternalText, SectionHead, textLinkOnDeepClass, WebLink } from '../ui';
import type { BlockContext, BlockData } from './types';
import { AttendedView, DemoNote, FaqView, IndicatorsView, NoticesView } from './views';

// The blocks that read published content (as anon, cached, cache.ts): projects, news, the latest weekly program,
// documents, questions, indicators, notices, the attended cases, the channels and the participation accesses. Each is a
// full-width band with the section's grammar (the new look, 03/12/2026); the band's colour comes from the page (ctx.tone:
// paper and the light band alternate), the weekly program is a deep olive band of its own. A block whose content is not
// there yet draws nothing, never something invented and never a note about how the site works.

const kindOf = <K extends WebItem['kind']>(items: WebItem[], kind: K) => items.filter((i): i is WebItem<K> => i.kind === kind);

export async function municipalityNames(): Promise<MuniNames> {
  return new Map((await getTerritories()).map((t) => [t.id, t.name]));
}

export async function ProjectsBlock({ data, ctx }: { data: BlockData<'projects'>; ctx: BlockContext }) {
  const [munis, items] = await Promise.all([
    municipalityNames(),
    data.ids?.length
      ? itemsByIds(data.ids).then((r) => kindOf(r, 'project'))
      : listItems({ kind: 'project', limit: data.limit ?? 6, municipalityId: data.municipalityId, category: data.category, state: data.state }).then((r) => r.items),
  ]);
  if (!items.length) return null;
  return (
    <Band tone={ctx.tone}>
      <SectionHead title={data.title || 'Gestión y obras'} as={ctx.heading} more={{ href: '/gestion', label: 'Ver todas las obras' }} />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((p) => (
          <li key={p.id} className="flex">
            <ProjectCard item={p} munis={munis} />
          </li>
        ))}
      </ul>
    </Band>
  );
}

// «See everything» of a list of news: of the kind the block shows, when it shows one.
const NEWS_MORE: Record<string, string> = {
  noticia: 'Ver todas las noticias',
  comunicado: 'Ver todos los comunicados',
  articulo: 'Ver más artículos de opinión',
  entrevista: 'Ver todas las entrevistas',
};

/** The latest news (or of one kind): the first one as a feature with its photo and the rest as a light list; two
 * items go side by side, each with its photo (the home's «Opinión», for one). */
export async function NewsBlock({ data, ctx }: { data: BlockData<'news'>; ctx: BlockContext }) {
  const { items } = await listItems({ kind: 'news', limit: data.limit ?? 4, category: data.category });
  if (!items.length) return null;
  const more = data.category
    ? { href: withQuery('/actualidad', { categoria: data.category }), label: NEWS_MORE[data.category] ?? 'Ver todas las noticias' }
    : { href: '/actualidad', label: 'Ver todas las noticias' };
  const [first, ...rest] = items;
  return (
    <Band tone={ctx.tone}>
      <SectionHead title={data.title || 'Últimas publicaciones'} as={ctx.heading} more={more} />
      {items.length === 2 ? (
        <ul className="grid gap-x-10 gap-y-10 md:grid-cols-2">
          {items.map((n) => (
            <li key={n.id}>
              <NewsCard item={n} withPhoto preview={ctx.preview} />
            </li>
          ))}
        </ul>
      ) : (
        <>
          <NewsFeature item={first} preview={ctx.preview} />
          {rest.length ? (
            <ul className={cn('mt-10 grid gap-x-10 gap-y-8', rest.length === 1 ? '' : rest.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3')}>
              {rest.map((n) => (
                <li key={n.id}>
                  <NewsCard item={n} />
                </li>
              ))}
            </ul>
          ) : null}
        </>
      )}
    </Band>
  );
}

/** The latest episode of the weekly program (or the episode or video the block names), lite: nothing of YouTube loads
 * until a tap. An episode without its video shows its title and the links (the public site draws no empty player). A
 * deep olive band of its own. */
export async function VideoBlock({ data, ctx }: { data: BlockData<'video'>; ctx: BlockContext }) {
  let episode: WebItem<'episode'> | null = null;
  if (data.episodeId) episode = kindOf(await itemsByIds([data.episodeId]), 'episode')[0] ?? null;
  else if (data.latestEpisode || !data.youtubeId) episode = (await listItems({ kind: 'episode', limit: 1 })).items[0] ?? null;
  const youtubeId = data.youtubeId ?? episode?.data.youtubeId ?? null;
  if (!episode && !youtubeId) return null;
  const title = episode?.data.title ?? data.title ?? 'Video';
  const poster = episode ? photoOf(episode.media, episode.data.coverId) : null;
  const channel = ctx.site.youtube;
  const framed = !!youtubeId || !!ctx.preview;
  const links = (
    <div className={framed ? 'mt-6 flex flex-col items-start gap-1' : 'flex flex-col items-start gap-1 lg:items-end'}>
      <WebLink href="/reporte-bernal" className={cn(textLinkOnDeepClass, 'inline-flex min-h-11 items-center')}>
        Ver todas las emisiones
      </WebLink>
      {channel ? (
        <span className={framed ? 'flex flex-col items-start' : 'flex flex-col items-start lg:items-end'}>
          <a href={channel.url} rel="noopener noreferrer" className={cn(textLinkOnDeepClass, 'inline-flex min-h-11 items-center wrap-anywhere')}>
            <ExternalText text={`Canal de YouTube ${channel.handle}`} />
          </a>
        </span>
      ) : null}
    </div>
  );
  return (
    <Band tone="deep">
      {/* With its video: the words beside the player. Without it: the words, and the links on the other side. */}
      <div className={cn('grid gap-8 lg:grid-cols-12 lg:gap-12', framed ? 'lg:items-center' : 'lg:items-end')}>
        <div className={framed ? 'lg:col-span-5' : 'lg:col-span-7'}>
          <SectionHead title={data.title || 'Video'} as={ctx.heading} tone="deep" className="mb-0 sm:mb-0" />
          {episode ? (
            <div className="mt-6 flex flex-col gap-3">
              <h3 className="font-display text-w-h3 font-normal">{episode.data.title}</h3>
              <EpisodeMeta item={episode} className="text-w-on-deep-2" />
              {episode.data.excerpt ? <p className="w-measure text-w-lead text-w-on-deep-2">{episode.data.excerpt}</p> : null}
            </div>
          ) : null}
          {framed ? links : null}
        </div>
        {framed ? (
          <div className="lg:col-span-7">
            <VideoFrame youtubeId={youtubeId} title={title} poster={poster} preview={ctx.preview} />
          </div>
        ) : (
          <div className="lg:col-span-5">{links}</div>
        )}
      </div>
    </Band>
  );
}

/** The 16:9 frame of a video: the lite player over the site's own poster, the poster untinted (the play button sits in
 * its corner, no layer over the picture). Without a video the public site draws no frame at all; the administrator's
 * preview draws the placeholders of what is still to link or upload. */
export function VideoFrame({ youtubeId, title, poster, preview = false }: { youtubeId: string | null; title: string; poster: FrozenMedia | null; preview?: boolean }) {
  if (!youtubeId && !preview) return null;
  return (
    <div className="relative aspect-video overflow-hidden bg-w-deepest">
      {youtubeId ? (
        <LiteYouTube id={youtubeId} title={title}>
          {poster ? (
            <MediaImage media={poster} sizes="(min-width: 1024px) 720px, 100vw" className="absolute inset-0 h-full w-full" />
          ) : preview ? (
            <PhotoPlaceholder className="absolute inset-0 h-full w-full" label="Imagen del episodio por subir" />
          ) : (
            // No poster yet: a plain dark frame under the play button, nothing written on it.
            <div className="absolute inset-0 bg-w-deepest" />
          )}
        </LiteYouTube>
      ) : (
        <PhotoPlaceholder className="absolute inset-0 h-full w-full" label="Video por enlazar desde el administrador" />
      )}
    </div>
  );
}

// «See everything» of a list of documents: the Semanario has its own page; the rest live in Transparencia.
function documentsMore(category: string | undefined): { href: string; label: string } {
  if (category === 'semanario') return { href: '/actualidad/semanario', label: 'Ver todas las ediciones' };
  return { href: category ? withQuery('/transparencia', { categoria: category }) : '/transparencia', label: 'Ver todos los documentos' };
}

export async function DocumentsBlock({ data, ctx }: { data: BlockData<'documents'>; ctx: BlockContext }) {
  const items = data.ids.length
    ? kindOf(await itemsByIds(data.ids), 'document')
    : (await listItems({ kind: 'document', limit: data.limit ?? 6, category: data.category })).items;
  if (!items.length) return null;
  return (
    <Band tone={ctx.tone}>
      {data.title ? <SectionHead title={data.title} as={ctx.heading} more={documentsMore(data.category)} /> : null}
      <ul className="border-b border-w-rule">
        {items.map((d) => (
          <DocumentRow key={d.id} item={d} preview={ctx.preview} inCategory={!!data.category} />
        ))}
      </ul>
    </Band>
  );
}

export async function FaqBlock({ data, ctx }: { data: BlockData<'faq'>; ctx: BlockContext }) {
  const items = data.ids?.length
    ? kindOf(await itemsByIds(data.ids), 'faq')
    : (await listItems({ kind: 'faq', limit: 50, category: data.group })).items;
  if (!items.length) return null;
  return (
    <Band tone={ctx.tone} innerClassName="max-w-5xl">
      <SectionHead title={data.title || 'Preguntas frecuentes'} as={ctx.heading} />
      <FaqView items={items} preview={ctx.preview} />
    </Band>
  );
}

export async function IndicatorsBlock({ data, ctx }: { data: BlockData<'indicators'>; ctx: BlockContext }) {
  // Only the indicators with their source (design §3); without any, the block is not drawn.
  const items = kindOf(await itemsByIds(data.ids), 'indicator')
    .filter((i) => indicatorShown(i.data))
    .sort((a, b) => (a.data.order ?? 1000) - (b.data.order ?? 1000));
  if (!items.length) return null;
  return (
    <Band tone={ctx.tone}>
      <SectionHead title={data.title || 'Gestión en cifras'} as={ctx.heading} />
      <IndicatorsView items={items} />
    </Band>
  );
}

export async function NoticesBlock({ data, ctx }: { data: BlockData<'notices'>; ctx: BlockContext }) {
  const [munis, { items }] = await Promise.all([municipalityNames(), listItems({ kind: 'notice', limit: data.limit ?? 12 })]);
  // Only while they apply (the page is drawn again at least every minute, tags.ts).
  const now = new Date();
  const active = items.filter((n) => noticeActive(n.data, now));
  if (!active.length) return null;
  return (
    <Band tone={ctx.tone}>
      <SectionHead title={data.title || 'Avisos de servicio'} as={ctx.heading} />
      <NoticesView items={active} munis={munis} now={now} />
    </Band>
  );
}

/** The resolved requests published without anyone's data (a name only with consent, else initials). Without any, the
 * block is not drawn. */
export async function AttendedBlock({ data, ctx }: { data: BlockData<'attended'>; ctx: BlockContext }) {
  const [items, munis, categories] = await Promise.all([getAttended(data.limit ?? 6), municipalityNames(), getRequestCategories()]);
  if (!items.length) return null;
  return (
    <Band tone={ctx.tone}>
      <SectionHead
        title={data.title || 'Casos atendidos'}
        as={ctx.heading}
        intro="Solicitudes resueltas a través de Atención ciudadana."
        more={{ href: ATTENTION.attended, label: 'Ver todos los casos' }}
      />
      <AttendedView items={items} names={{ munis, categories: new Map(categories.map((c) => [c.id, c.name])) }} />
      <DemoNote show={ctx.site.demo}>Casos de ejemplo de la versión de prueba.</DemoNote>
    </Band>
  );
}

/** The official channels as a row of square chips. Without any (production before the team verifies them), the block
 * is not drawn. */
export function ChannelsBlock({ data, ctx }: { data: BlockData<'channels'>; ctx: BlockContext }) {
  const channels = orderedChannels(ctx.site);
  if (!channels.length) return null;
  return (
    <Band tone={ctx.tone}>
      <SectionHead title={data.title || 'Canales oficiales'} as={ctx.heading} more={{ href: '/canales', label: 'Cómo identificar las cuentas oficiales' }} />
      <PendingAccountsNote channels={channels} demo={ctx.site.demo} className="mb-5 text-w-ink-2" />
      <ChannelPills channels={channels} />
    </Band>
  );
}

export function ParticipationBlock({ data, ctx }: { data: BlockData<'participation'>; ctx: BlockContext }) {
  return <ParticipationActions title={data.title || 'Atención ciudadana'} as={ctx.heading} tone={ctx.tone} />;
}
