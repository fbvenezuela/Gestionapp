import { Suspense, type ReactNode } from 'react';
import { FlaskConicalIcon } from './icons';
import type { Site } from '@/lib/web/site-settings';
import { literata } from './fonts';
import { NavProgress } from './nav-progress';
import { Reveal } from './reveal';
import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';

// The frame of every public page (the (web) layout, the 404 page and the administrator's preview): «Saltar al
// contenido», the demo band, the header, the page and the footer. Its own frame, none of the panel's (no assistant, no
// service worker, no panel scripts, D-91): the paper background over the panel's glass one, the display serif
// (fonts.ts) and the web's colours (w-*, tokens.css «Web»). .web-frame scopes the web's base rules (globals.css).

/** D-95: the test version says so on every page (it cannot be closed): its texts as they are, 14 px at 600, two lines
 * allowed on a phone, and not sticky (it scrolls away with the page). */
export function DemoBanner({ text }: { text: string }) {
  return (
    <aside aria-label="Versión de prueba" className="bg-w-banner text-w-on-banner">
      <p className="w-wrap flex items-center justify-center gap-2 py-2 text-center text-sm leading-snug font-semibold">
        <FlaskConicalIcon className="h-4 w-4 shrink-0" />
        {text}
      </p>
    </aside>
  );
}

export function PublicChrome({ site, children }: { site: Site; children: ReactNode }) {
  return (
    <div className={`${literata.variable} web-frame flex min-h-dvh flex-col bg-w-paper text-w-ink`}>
      {/* The bar reads the address (useSearchParams): its own empty boundary, so a static page never waits for it. */}
      <Suspense fallback={null}>
        <NavProgress />
      </Suspense>
      <a
        href="#contenido"
        className="sr-only z-50 rounded-w-control bg-w-deep px-5 py-3 font-semibold text-w-on-deep focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Saltar al contenido
      </a>
      {site.demo ? <DemoBanner text={site.demoBanner} /> : null}
      <SiteHeader site={site} />
      <main id="contenido" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
      <SiteFooter site={site} />
      <Reveal />
    </div>
  );
}
