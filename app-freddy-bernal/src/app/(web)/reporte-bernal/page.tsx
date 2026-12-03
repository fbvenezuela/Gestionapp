import type { Metadata } from 'next';
import { EpisodeMeta, Topics } from '@/components/web/cards';
import { VideoFrame } from '@/components/web/blocks/data';
import { photoOf } from '@/components/web/media';
import { EmptyState, Pagination } from '@/components/web/states';
import { buttonClass, cardClass, Container, ExternalText, PageIntro, SafeLink } from '@/components/web/ui';
import { listItems, type WebItem } from '@/lib/web/cache';
import { pageParam, withQuery } from '@/lib/web/params';
import { pageMetadata } from '@/lib/web/seo';
import { getSite } from '@/lib/web/site';
import { navLabel } from '@/lib/web/site-settings';
import { cn } from '@/components/web/cn';

// The weekly program (design §2, docs/diagnostico.md problem 2): every broadcast with its date, topics and links; the
// video loads only when tapped (youtube-nocookie.com, src/components/web/lite-youtube.tsx), and the channel is the one
// the site's settings name (the active one: the old, abandoned channel is inactive there and never shows). A broadcast
// whose video is not linked yet shows its title and date, with no empty player. With no broadcast here yet, the page
// sends the reader to the channel, where they are published (the program exists even when this list is empty).
export const revalidate = 60;

const PER_PAGE = 12;

type Search = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> {
  const [site, sp] = await Promise.all([getSite(), searchParams]);
  const page = pageParam(sp.pagina);
  const name = navLabel(site, '/reporte-bernal', site.programName);
  return pageMetadata(
    {
      title: page > 1 ? `${name}, página ${page}` : name,
      description: `Emisiones de ${name}, el programa semanal del gobernador.`,
      path: withQuery('/reporte-bernal', { pagina: page }),
    },
    site,
  );
}

function EpisodeLinks({ item }: { item: WebItem<'episode'> }) {
  if (!item.data.links?.length) return null;
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1">
      {item.data.links.map((l, i) => (
        <li key={`${l.url}-${i}`}>
          <SafeLink href={l.url} className="inline-flex min-h-11 items-center font-semibold text-w-olive-ink underline decoration-1 underline-offset-4 hover:decoration-2">
            <ExternalText text={l.label} />
          </SafeLink>
        </li>
      ))}
    </ul>
  );
}

export default async function ProgramPage({ searchParams }: { searchParams: Search }) {
  const [site, sp] = await Promise.all([getSite(), searchParams]);
  const page = pageParam(sp.pagina);
  const name = navLabel(site, '/reporte-bernal', site.programName);
  const { items, total } = await listItems({ kind: 'episode', limit: PER_PAGE, offset: (page - 1) * PER_PAGE });
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const [latest, ...rest] = page === 1 ? items : [undefined, ...items];
  const channel = site.youtube;

  return (
    <>
      <PageIntro title={name} intro={`Programa semanal del gobernador ${site.name}.`}>
        {channel && items.length ? (
          <p className="mt-6 flex flex-wrap items-center gap-2 text-lg">
            <a href={channel.url} rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold text-w-on-deep underline decoration-1 underline-offset-4 hover:decoration-2">
              <ExternalText text={`Canal de YouTube ${channel.handle || channel.label}`} />
            </a>
          </p>
        ) : null}
      </PageIntro>
      <Container className="pb-20 pt-10 sm:pt-14">
        {latest ? (
          <section
            aria-labelledby="ultimo"
            className={cn(
              'border-t-2 border-w-ink pt-8 text-w-ink',
              latest.data.youtubeId ? 'grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-12' : '',
            )}
          >
            {latest.data.youtubeId ? (
              <div className="lg:col-span-7">
                <VideoFrame youtubeId={latest.data.youtubeId} title={latest.data.title} poster={photoOf(latest.media, latest.data.coverId)} />
              </div>
            ) : null}
            <div className={cn('flex flex-col gap-3', latest.data.youtubeId ? 'lg:col-span-5' : 'max-w-3xl')}>
              <p className="text-w-eyebrow font-semibold uppercase tracking-[0.12em] text-w-olive-ink">Última emisión</p>
              <h2 id="ultimo" className="font-display text-w-h2 font-normal">
                {latest.data.title}
              </h2>
              <EpisodeMeta item={latest} />
              {latest.data.excerpt ? <p className="text-w-lead text-w-ink-2">{latest.data.excerpt}</p> : null}
            </div>
          </section>
        ) : null}
        {latest?.data.topics?.length || latest?.data.links?.length ? (
          <div className="mt-4 flex flex-col gap-3">
            <Topics topics={latest.data.topics} />
            <EpisodeLinks item={latest} />
          </div>
        ) : null}

        {rest.length ? (
          <section aria-labelledby="emisiones" className="mt-14">
            <h2 id="emisiones" className="mb-8 font-display text-w-h2 font-normal text-w-ink">
              {page === 1 ? 'Emisiones anteriores' : 'Emisiones'}
            </h2>
            <ul className="grid gap-4 md:grid-cols-2">
              {rest.map((e) =>
                e ? (
                  <li key={e.id} className={cn(cardClass, 'flex flex-col gap-3 p-6')}>
                    <h3 className="font-display text-[1.375rem] leading-snug font-normal text-w-ink">{e.data.title}</h3>
                    <EpisodeMeta item={e} />
                    {e.data.excerpt ? <p className="text-base leading-relaxed text-w-ink-2">{e.data.excerpt}</p> : null}
                    <Topics topics={e.data.topics} />
                    {e.data.youtubeId ? (
                      <div className="mt-2">
                        <VideoFrame youtubeId={e.data.youtubeId} title={e.data.title} poster={photoOf(e.media, e.data.coverId)} />
                      </div>
                    ) : null}
                    <EpisodeLinks item={e} />
                  </li>
                ) : null,
              )}
            </ul>
          </section>
        ) : null}
        {!items.length && page === 1 && channel ? (
          <div className="flex flex-col items-start gap-5">
            <p className="w-measure text-w-lead text-w-ink">Las emisiones de {name} se publican en el canal oficial de YouTube.</p>
            <a href={channel.url} rel="noopener noreferrer" className={buttonClass('olive')}>
              <ExternalText text="Ver las emisiones en YouTube" />
            </a>
          </div>
        ) : !items.length ? (
          <EmptyState title="Aún no hay emisiones publicadas." />
        ) : null}
        <Pagination page={page} pages={pages} hrefFor={(p) => withQuery('/reporte-bernal', { pagina: p })} label="Páginas de emisiones" />
      </Container>
    </>
  );
}
