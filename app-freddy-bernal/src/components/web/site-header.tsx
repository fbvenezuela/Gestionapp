import { BrandLogo } from '@/components/brand/brand-logo';
import { MAILBOXES_LABEL, MAILBOXES_PATH, OTHER_PROCEDURES, OTHER_PROCEDURES_LABEL } from '@/lib/participation/mailboxes';
import type { Site } from '@/lib/web/site-settings';
import { ATTENTION } from '@/lib/web/links';
import { orderedChannels } from './channels';
import { Doors } from './doors';
import { ArrowUpRightIcon, MenuIcon, XIcon } from './icons';
import { MenuCloser } from './menu-closer';
import { NavList } from './nav-list';
import { ButtonLink, WebLink } from './ui';

// The website's header (the new look, 03/12/2026). On a phone, one sticky 64 px row: the name (or the client's logo,
// src/components/brand/brand-logo.tsx) on the left and «Menú» on the right, a native <details> that opens on the first
// tap with no JavaScript (the old site's menu needed two). From 1200 px, two rows: a sticky row of actions (the name,
// «Consultar mi solicitud» and «Buzones», the screen's one accent fill, to the neutral /atencion/buzones) and the
// sections' row under it, which scrolls away and wraps. The page keeps room above what the keyboard focuses
// (scroll-padding in globals.css), so the sticky row never covers it.

const ROW_LABEL = 'text-w-eyebrow font-semibold uppercase tracking-[0.12em] text-w-olive-ink';

/** The phone's menu, in this order: the three doors, «Consultar mi solicitud», «Otros trámites», the sections and the
 * official channels. */
function MenuPanel({ site }: { site: Site }) {
  const channels = orderedChannels(site);
  return (
    <div className="absolute inset-x-0 top-full z-40 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-w-rule bg-w-paper">
      <div className="w-wrap flex flex-col gap-8 pb-10 pt-6">
        <section aria-labelledby="menu-buzones">
          <h2 id="menu-buzones" className={ROW_LABEL}>
            {MAILBOXES_LABEL}
          </h2>
          <Doors tone="paper" className="mt-2" />
          <WebLink href={ATTENTION.lookup} className="mt-2 flex min-h-12 items-center justify-between border-b border-w-rule text-lg font-medium text-w-ink">
            Consultar mi solicitud
          </WebLink>
        </section>
        <section aria-labelledby="menu-otros">
          <h2 id="menu-otros" className={ROW_LABEL}>
            {OTHER_PROCEDURES_LABEL}
          </h2>
          <ul className="mt-2 flex flex-col">
            {OTHER_PROCEDURES.map((p) => (
              <li key={p.href}>
                <WebLink href={p.href} className="flex min-h-12 items-center border-b border-w-rule text-base font-medium text-w-ink hover:text-w-olive-ink">
                  {p.label}
                </WebLink>
              </li>
            ))}
          </ul>
        </section>
        <nav aria-label="Secciones">
          <h2 className={ROW_LABEL}>Secciones</h2>
          <div className="mt-2">
            <NavList items={site.navigation} variant="menu" />
          </div>
        </nav>
        {channels.length ? (
          <section aria-labelledby="menu-canales">
            <h2 id="menu-canales" className={ROW_LABEL}>
              Canales oficiales
            </h2>
            <ul className="mt-2 flex flex-col">
              {channels.map((c) => (
                <li key={c.url}>
                  <a
                    href={c.url}
                    rel="noopener noreferrer nofollow"
                    className="flex min-h-12 flex-wrap items-center gap-x-2 border-b border-w-rule text-base text-w-ink wrap-anywhere"
                  >
                    <span className="font-semibold">{c.networkLabel}</span>
                    {c.handle ? <span className="text-w-ink-2">{c.handle}</span> : null}
                    <ArrowUpRightIcon className="h-4 w-4 shrink-0" />
                  </a>
                </li>
              ))}
            </ul>
            <WebLink href="/canales" className="mt-2 inline-flex min-h-11 items-center font-semibold text-w-olive-ink underline decoration-1 underline-offset-4">
              Cómo identificar las cuentas oficiales
            </WebLink>
          </section>
        ) : null}
      </div>
      <MenuCloser />
    </div>
  );
}

export function SiteHeader({ site }: { site: Site }) {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-w-rule bg-w-paper text-w-ink">
        <div className="w-wrap flex h-16 items-center gap-4">
          <WebLink href="/" className="mr-auto flex min-h-11 min-w-0 items-center">
            <BrandLogo identity={site.identity} name={site.name} title={site.title} titleClassName="hidden text-[13px] font-medium leading-snug text-w-ink-2 sm:block" />
          </WebLink>
          <div className="hidden items-center gap-3 min-[1200px]:flex">
            <ButtonLink href={ATTENTION.lookup} variant="outline" size="sm">
              Consultar mi solicitud
            </ButtonLink>
            <ButtonLink href={MAILBOXES_PATH} variant="action" size="sm" className="px-6">
              {MAILBOXES_LABEL}
            </ButtonLink>
          </div>
          <details className="group min-[1200px]:hidden">
            <summary className="flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center gap-2 rounded-w-control border border-w-ink px-3 text-[15px] font-semibold text-w-ink [&::-webkit-details-marker]:hidden">
              <MenuIcon className="h-5 w-5 group-open:hidden" />
              <XIcon className="hidden h-5 w-5 group-open:block" />
              <span className="group-open:hidden">Menú</span>
              <span className="hidden group-open:inline">Cerrar</span>
            </summary>
            <MenuPanel site={site} />
          </details>
        </div>
      </header>
      <nav aria-label="Principal" className="hidden border-b border-w-rule bg-w-paper min-[1200px]:block">
        <div className="w-wrap">
          <NavList items={site.navigation} variant="bar" />
        </div>
      </nav>
    </>
  );
}
