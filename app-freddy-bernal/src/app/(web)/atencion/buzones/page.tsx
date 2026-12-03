import type { Metadata } from 'next';
import { connection } from 'next/server';
import { env, isDemo } from '@/lib/env';
import { maxAttachmentBytes } from '@/lib/actions/participation-core';
import { startStep } from '@/lib/actions/participation-mailbox';
import { DOOR_MAILBOXES, MAILBOXES_CLOSED_TEXT, MAILBOX_HINT, MAILBOX_NAME, mailboxesOpen } from '@/lib/participation/mailboxes';
import { turnstileEnabled } from '@/lib/participation/turnstile';
import { getSite } from '@/lib/web/site';
import { Band } from '@/components/participation/kit';
import { MailboxesApp } from '@/components/participation/mailbox-forms';
import { MailboxNoJsForm } from '@/components/participation/mailbox-nojs';
import { DemoDataWarning } from '@/components/participation/demo-warning';
import { loadMailboxCatalog } from '../_lib/data';

// «Buzones · {site}» (decision 3 of 03/12/2026): the ONE address of the three mailboxes. The chooser and the three forms
// live in one client component (the chosen mailbox only in its state); without JavaScript, three <details> with a plain
// form each. Dynamic (each visit gets its own send key and suggested phrase for the forms without JavaScript) and never
// cached; read as anon.
export const metadata: Metadata = {
  title: 'Buzones',
  description: 'Buzón de ayudas, Reporte de vías y Buzón de corrupción. No necesita registrarse.',
  alternates: { canonical: '/atencion/buzones' },
  robots: { index: false, follow: true },
};

export default async function MailboxesPage() {
  await connection();
  const [catalog, site] = await Promise.all([loadMailboxCatalog(), getSite()]);
  const demo = isDemo();
  const turnstileOn = turnstileEnabled();
  const open = mailboxesOpen({ demo, turnstileKeys: turnstileOn });
  const starts = Object.fromEntries(DOOR_MAILBOXES.map((m) => [m, startStep()])) as Record<(typeof DOOR_MAILBOXES)[number], ReturnType<typeof startStep>>;

  if (!open) {
    return (
      <div className="w-full bg-ivory text-text">
        <Band>
          <h1 className="text-[2rem] leading-[1.1] text-text sm:text-5xl">Buzones</h1>
          <p className="mt-4 text-lg text-text-2">{MAILBOXES_CLOSED_TEXT}</p>
        </Band>
      </div>
    );
  }

  return (
    <div className="w-full bg-ivory text-text">
      <Band className="pb-4 sm:pb-6">
        <DemoDataWarning demo={demo} className="mb-6 max-w-3xl" />
        <div className="js-only">
          <MailboxesApp
            catalog={catalog}
            demo={demo}
            turnstileSiteKey={turnstileOn ? env.turnstile.siteKey : null}
            maxFileBytes={maxAttachmentBytes()}
            authorities={site.authorities}
          />
        </div>
        <noscript>
          <style>{'.js-only{display:none!important}'}</style>
          <h1 className="text-[2rem] leading-[1.1] text-text">Buzones</h1>
          <div className="mt-6 flex flex-col border-t border-border">
            {DOOR_MAILBOXES.map((m) => {
              const s = starts[m];
              return (
                <details key={m} className="border-b border-border py-2">
                  <summary className="flex min-h-[72px] cursor-pointer flex-col justify-center gap-1 px-1">
                    <span className="text-2xl text-text">{MAILBOX_NAME[m]}</span>
                    <span className="text-[15px] text-text-2">{MAILBOX_HINT[m]}</span>
                  </summary>
                  <div className="py-4">
                    <MailboxNoJsForm
                      mailbox={m}
                      categories={catalog.categories[m]}
                      municipalities={catalog.municipalities}
                      start={s.ok ? { key: s.key, fillToken: s.fillToken, phrase: s.phrase } : null}
                      demo={demo}
                      turnstileOn={turnstileOn}
                    />
                  </div>
                </details>
              );
            })}
          </div>
        </noscript>
      </Band>
    </div>
  );
}
