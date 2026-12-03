import { BrandLogo } from '@/components/brand/brand-logo';
import { DOOR_MAILBOXES, MAILBOX_NAME } from '@/lib/participation/mailboxes';
import { EMERGENCY_NOTICE } from '@/lib/participation/notices';
import type { Site } from '@/lib/web/site-settings';
import { currentYear } from '@/lib/web/format';
import { ROAD_MAP_PATH } from '@/lib/web/home-road';
import { ATTENTION } from '@/lib/web/links';
import { PendingAccountsNote, orderedChannels } from './channels';
import { DoorLink } from './door-link';
import { ArrowUpRightIcon, TriangleAlertIcon } from './icons';
import { NavList } from './nav-list';
import { WebLink } from './ui';

// The footer (the new look, 03/12/2026), on the deepest olive: the name (or the logo's white version), the invitation to
// the three mailboxes with their names as doors, three columns (the sections; the official channels, from the one list
// of the site's settings: in production only the verified ones, the test version also the ones still to confirm, with
// one line that says so; and «Atención»: consult a request, the attended cases, the road map and «not an emergency
// service», the one legal text of src/lib/participation/notices.ts), the legal pages, a year that changes by itself,
// the staff's door to the panel and the demo's text.

const link = 'inline-flex min-h-11 items-center text-[15px] text-w-on-deep underline-offset-4 hover:underline';
const colTitle = 'mb-3 text-w-eyebrow font-semibold uppercase tracking-[0.12em] text-w-on-deep-2';

export function SiteFooter({ site }: { site: Site }) {
  const channels = orderedChannels(site);
  return (
    <footer className="w-on-deep mt-auto bg-w-deepest text-w-on-deep">
      <div className="w-wrap py-14 lg:py-20">
        <BrandLogo
          identity={site.identity}
          name={site.name}
          title={site.title}
          surface="dark"
          className="text-w-on-deep"
          titleClassName="mt-1 text-base font-medium leading-snug text-w-on-deep-2"
        />
        {site.slogan ? <p className="mt-3 max-w-xl text-base text-w-on-deep-2">{site.slogan}</p> : null}

        <div className="mt-10 border-t border-w-rule-on-deep pt-8">
          <p className="max-w-2xl text-w-lead text-w-on-deep">¿Necesita ayuda, vio una vía dañada o quiere denunciar corrupción? Use los buzones.</p>
          <ul aria-label="Buzones" className="mt-3 flex flex-col gap-x-8 sm:flex-row sm:flex-wrap">
            {DOOR_MAILBOXES.map((id) => (
              <li key={id}>
                <DoorLink door={id} className="inline-flex min-h-11 items-center gap-2 font-display text-xl text-w-on-deep underline decoration-1 underline-offset-4 hover:decoration-2">
                  {MAILBOX_NAME[id]}
                </DoorLink>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-12 grid gap-10 md:grid-cols-3">
          <nav aria-label="Mapa del sitio">
            <h2 className={colTitle}>Secciones</h2>
            <NavList items={site.navigation} variant="footer" />
          </nav>

          <div>
            <h2 className={colTitle}>Canales oficiales</h2>
            {channels.length ? (
              <ul className="flex flex-col gap-1">
                {/* Each account on its own line, however long its name. */}
                {channels.map((c) => (
                  <li key={c.url} className="flex flex-col items-start">
                    <a href={c.url} rel="noopener noreferrer nofollow" className={`${link} flex-wrap gap-x-1.5 wrap-anywhere`}>
                      <span className="font-semibold">{c.networkLabel}</span>
                      {c.handle ? <span>{c.handle}</span> : null}
                      {c.verified ? <span className="sr-only">(verificada)</span> : null}
                      <ArrowUpRightIcon className="h-4 w-4 shrink-0" />
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
            <PendingAccountsNote channels={channels} demo={site.demo} className="mt-3 max-w-xs text-w-on-deep-2" />
            <WebLink href="/canales" className={`${link} mt-2 font-semibold underline`}>
              Cómo identificar las cuentas oficiales
            </WebLink>
          </div>

          <div>
            <h2 className={colTitle}>Atención</h2>
            <ul className="flex flex-col gap-1">
              <li>
                <WebLink href={ATTENTION.lookup} className={link}>
                  Consultar mi solicitud
                </WebLink>
              </li>
              <li>
                <WebLink href={ATTENTION.attended} className={link}>
                  Casos atendidos
                </WebLink>
              </li>
              <li>
                <WebLink href={ROAD_MAP_PATH} className={link}>
                  Mapa de vías
                </WebLink>
              </li>
            </ul>
            <p className="mt-4 flex max-w-sm items-start gap-2 text-[15px] leading-relaxed text-w-on-deep-2">
              <TriangleAlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-w-accent-on-deep" />
              {EMERGENCY_NOTICE}
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-w-rule-on-deep">
        <div className="w-wrap flex flex-col gap-3 py-6 text-[15px] md:flex-row md:flex-wrap md:items-center md:gap-x-6">
          <p>
            © {currentYear()} {site.name}. Todos los derechos reservados.
          </p>
          {site.legal.length ? (
            <ul className="flex flex-wrap gap-x-5">
              {site.legal.map((l) => (
                <li key={l.path}>
                  <WebLink href={l.path} className={link}>
                    {l.label}
                  </WebLink>
                </li>
              ))}
            </ul>
          ) : null}
          <WebLink href="/panel" className={`${link} md:ml-auto`}>
            Acceso del personal
          </WebLink>
          {site.demo ? <p className="w-full text-sm text-w-on-deep-2">{site.demoBanner}</p> : null}
        </div>
      </div>
    </footer>
  );
}
