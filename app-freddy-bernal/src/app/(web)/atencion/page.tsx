import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { getAttended } from '@/lib/web/cache';
import { DOOR_MAILBOXES, MAILBOX_HINT, MAILBOX_NAME } from '@/lib/participation/mailboxes';
import { CORRUPCION_PROMISES } from '@/lib/participation/mailbox-texts';
import { homeRoadNumbers } from '@/lib/web/home-road';
import { Band, BtnLink, Notice } from '@/components/participation/kit';
import { ParticipationNav } from '@/components/participation/participation-nav';
import { RichTextLite } from '@/components/participation/rich-text-lite';
import { OtherRows } from '@/components/participation/mailbox-forms';
import { MailboxDoorLink } from '@/components/participation/road-map-loader';
import { StateChip } from '@/components/participation/road-chips';
import { ANTI_FRAUD_NOTICE, PUBLICATION_NOTICE, STATE_PLAIN, USUAL_PATH } from '@/components/participation/words';
import { loadAttentionFaqs, loadVerifiedContacts } from './_lib/data';

export const metadata: Metadata = {
  title: 'Atención ciudadana',
  description: 'Buzón de ayudas, Reporte de vías y Buzón de corrupción: envíe su caso al despacho del gobernador y sígalo con su código y su frase. No necesita registrarse.',
  alternates: { canonical: '/atencion' },
};

const STEPS = [
  { title: 'Elija el buzón', text: 'Ayudas, vías o corrupción. No necesita registrarse ni dar su nombre.' },
  { title: 'Su código y su frase', text: 'Al enviar recibe un código y una frase clave. Anótelos en un papel: con los dos consulta su caso.' },
  { title: 'Revisión y asignación', text: 'El personal de atención revisa el caso y lo pasa al área que lo atiende.' },
  { title: 'Seguimiento', text: 'En «Consultar mi solicitud» ve el estado, responde lo que le pregunten y agrega pruebas.' },
];

const fmt = (n: number) => new Intl.NumberFormat('es-VE').format(n);

// The attention desk's hub (03/12/2026): the three mailboxes first (each opens on /atencion/buzones, the address never
// says which), the other procedures under them, how it works, the states, the corruption mailbox's promises, the road
// map, the FAQs of the group «atencion», the verified contacts and «Casos atendidos». Read as anon, at request time.
// Square and flat, on the web's tokens (package A restyles them).
export default async function AttentionPage() {
  await connection();
  const [faqs, contacts, attended, road] = await Promise.all([loadAttentionFaqs(), loadVerifiedContacts(), getAttended(1), homeRoadNumbers()]);
  const hasAttended = attended.length > 0;

  return (
    <div className="w-full bg-ivory text-text">
      <Band className="pb-8 sm:pb-12">
        <ParticipationNav current="inicio" attended={hasAttended} />
        <header className="flex max-w-3xl flex-col gap-4">
          <h1 className="text-[2rem] leading-[1.1] tracking-tight text-text sm:text-5xl">Atención ciudadana</h1>
          <p className="text-lg leading-relaxed text-text-2">
            Envíe su caso al despacho del gobernador y sígalo con su código y su frase clave. No necesita registrarse.
          </p>
        </header>
        {/* The kinds of request, for screen readers: the three mailboxes, then «Otros trámites». */}
        <h2 className="sr-only">Tipos de solicitud</h2>
        <ul className="mt-8 flex flex-col border-t border-border lg:flex-row lg:border-b" aria-label="Buzones">
          {DOOR_MAILBOXES.map((m) => (
            <li key={m} className="border-b border-border lg:flex-1 lg:border-b-0 lg:border-r lg:last:border-r-0">
              <MailboxDoorLink mailbox={m} className="group flex min-h-[72px] items-center justify-between gap-4 px-1 py-4 hover:bg-surface-2 lg:h-full lg:flex-col lg:items-start lg:p-6">
                <span className="flex flex-col gap-1">
                  <span className="text-2xl leading-tight text-text sm:text-3xl">{MAILBOX_NAME[m]}</span>
                  <span className="text-[15px] text-text-2">{MAILBOX_HINT[m]}</span>
                </span>
                <ArrowRight className="h-6 w-6 shrink-0 text-text" aria-hidden />
              </MailboxDoorLink>
            </li>
          ))}
        </ul>
        <div className="mt-6 max-w-3xl">
          <OtherRows />
        </div>
      </Band>

      <Band className="bg-surface" aria-labelledby="procedimiento">
        <h2 id="procedimiento" className="text-3xl leading-tight tracking-tight sm:text-4xl">
          Procedimiento
        </h2>
        <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex flex-col gap-3 border-t-2 border-text pt-4">
              <span className="text-4xl leading-none text-action-ink" aria-hidden>
                {i + 1}
              </span>
              <h3 className="text-xl font-semibold">{s.title}</h3>
              <p className="text-[17px] leading-relaxed text-text-2">{s.text}</p>
            </li>
          ))}
        </ol>
      </Band>

      <Band aria-labelledby="estados">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div>
            <h2 id="estados" className="text-3xl leading-tight tracking-tight sm:text-4xl">
              Estados de una solicitud
            </h2>
            <p className="mt-4 text-[17px] leading-relaxed text-text-2">
              Cada cambio queda en el historial. Si hace falta más información, se le pregunta por esta misma vía. Cuando el caso se marque como
              resuelto, usted podrá confirmar si el problema se resolvió.
            </p>
          </div>
          <ol className="flex flex-col border-t border-border">
            {USUAL_PATH.map((s) => (
              <li key={s} className="border-b border-border py-3">
                <span className="block font-semibold">{STATE_PLAIN[s].label}</span>
                <span className="block text-[15px] leading-snug text-text-2">{STATE_PLAIN[s].text}</span>
              </li>
            ))}
            <li className="py-3 text-[15px] leading-snug text-text-2">
              También puede pasar a «{STATE_PLAIN.requiere_informacion.label}», o a «{STATE_PLAIN.derivado.label}» si la atiende otro organismo.
            </li>
          </ol>
        </div>
      </Band>

      <Band className="bg-surface" aria-labelledby="vias">
        <div className="flex max-w-3xl flex-col gap-4">
          <p className="text-sm uppercase tracking-[0.08em] text-accent-ink">Reporte de vías</p>
          <h2 id="vias" className="text-3xl leading-tight tracking-tight sm:text-4xl">
            Lo reportado y lo arreglado
          </h2>
          {road ? (
            <p className="flex flex-wrap items-center gap-3 text-[17px] text-text">
              En los últimos 12 meses: {fmt(road.total)} reportes.
              <StateChip state="recibido" count={fmt(road.recibido)} />
              <StateChip state="en_camino" count={fmt(road.enCamino)} />
              <StateChip state="arreglado" count={fmt(road.arreglado)} />
            </p>
          ) : null}
          <div className="flex flex-col gap-3 sm:flex-row">
            <BtnLink href="/atencion/vias/mapa" tone="outline" size="md">
              Ver el mapa de vías <ArrowRight className="h-4 w-4" aria-hidden />
            </BtnLink>
          </div>
        </div>
      </Band>

      <Band className="bg-charcoal text-on-charcoal" aria-labelledby="corrupcion">
        <div className="flex max-w-3xl flex-col gap-4">
          <h2 id="corrupcion" className="text-3xl leading-tight tracking-tight">
            {MAILBOX_NAME.corrupcion}
          </h2>
          <ul className="flex flex-col gap-3">
            {CORRUPCION_PROMISES.map((p) => (
              <li key={p} className="text-[17px] leading-relaxed">
                {p}
              </li>
            ))}
          </ul>
          <div>
            <MailboxDoorLink
              mailbox="corrupcion"
              className="mt-2 inline-flex min-h-12 items-center gap-2 border-2 border-on-charcoal px-5 text-on-charcoal hover:bg-on-charcoal hover:text-charcoal"
            >
              Abrir el {MAILBOX_NAME.corrupcion} <ArrowRight className="h-4 w-4" aria-hidden />
            </MailboxDoorLink>
          </div>
        </div>
      </Band>

      {faqs.length ? (
        <Band aria-labelledby="preguntas">
          <div className="grid gap-10 lg:grid-cols-[18rem_minmax(0,1fr)]">
            <h2 id="preguntas" className="text-3xl leading-tight tracking-tight">
              Preguntas frecuentes
            </h2>
            <div className="flex flex-col divide-y divide-border border-y border-border">
              {faqs.map((f) => (
                <details key={f.id} className="group py-4">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                    <span>{f.data.title}</span>
                    <ChevronDown className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
                  </summary>
                  <div className="mt-3">
                    <RichTextLite nodes={f.data.answer} />
                  </div>
                </details>
              ))}
            </div>
          </div>
        </Band>
      ) : null}

      <Band className="bg-surface" aria-labelledby="contactos">
        <div className="grid gap-10 lg:grid-cols-[18rem_minmax(0,1fr)]">
          <h2 id="contactos" className="text-3xl leading-tight tracking-tight">
            Otros canales
          </h2>
          {contacts.length ? (
            <ul className="grid gap-4 sm:grid-cols-2">
              {contacts.map((c) => (
                <li key={`${c.label}-${c.value}`} className="border border-border bg-ivory p-5">
                  <p className="text-sm font-semibold text-text-2">{c.label}</p>
                  {c.href ? (
                    <a href={c.href} className="mt-1 block break-words text-lg font-semibold text-accent-ink underline underline-offset-2" {...(c.href.startsWith('https:') ? { rel: 'noopener noreferrer' } : {})}>
                      {c.value}
                    </a>
                  ) : (
                    <p className="mt-1 break-words text-lg font-semibold">{c.value}</p>
                  )}
                  {c.note ? <p className="mt-1 text-[15px] text-text-2">{c.note}</p> : null}
                </li>
              ))}
            </ul>
          ) : (
            <Notice tone="info" title="Canal de atención">
              Las solicitudes se reciben únicamente a través de este sitio. {ANTI_FRAUD_NOTICE}
            </Notice>
          )}
        </div>
      </Band>

      {hasAttended ? (
        <Band aria-labelledby="atendidos-enlace">
          <div className="flex flex-col items-start gap-4 border border-border bg-surface p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div>
              <h2 id="atendidos-enlace" className="text-2xl">
                Casos atendidos
              </h2>
              <p className="mt-1 text-[17px] text-text-2">{PUBLICATION_NOTICE}</p>
            </div>
            <Link href="/atencion/atendido" className="inline-flex min-h-12 items-center gap-2 border-2 border-text px-5 text-text hover:bg-surface-2">
              Ver casos atendidos <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </Band>
      ) : null}
    </div>
  );
}
