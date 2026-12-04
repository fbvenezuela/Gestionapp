'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, ClipboardCopy, LocateFixed, RefreshCw, Send, Sparkles, Trash2 } from 'lucide-react';
import {
  DOOR_MAILBOXES, MAILBOX_HINT, MAILBOX_NAME, OTHER_PROCEDURES, OTHER_PROCEDURES_LABEL, SIMILAR_JOIN_LABEL, SIMILAR_OTHER_LABEL, similarOfferText,
  type DoorMailbox, type GeneratedPhrase, type PhraseChoice, type ProofOfWorkChallenge, type SimilarCount,
} from '@/lib/participation/mailboxes';
import {
  AYUDAS_FOR_WHOM, AYUDAS_FOR_WHOM_LABEL, AYUDAS_LEAD, AYUDAS_MORE_LABEL, AYUDAS_PHOTOS_NOTE, AYUDAS_SEND, AYUDAS_STEPS, AYUDAS_WHAT_LABEL,
  CORRUPCION_BEFORE, CORRUPCION_CONTACT_CHECK, CORRUPCION_CONTACT_NOTE, CORRUPCION_COPY_TEXT, CORRUPCION_FOLLOW, CORRUPCION_LEAD, CORRUPCION_NO_NAME,
  CORRUPCION_PROMISES, CORRUPCION_SEND, CORRUPCION_START, CORRUPCION_STEPS, CORRUPCION_TEXT_LABEL, CORRUPCION_WHEN, CORRUPCION_WHEN_LABEL,
  DEMO_CORRUPTION_CHECK, PHRASE_ANOTHER, PHRASE_HINT, PHRASE_LABEL, PHRASE_SUGGEST, VIAS_LEAD, VIAS_LINE_LABEL, VIAS_MAP_HELP, VIAS_POINT_CONSENT,
  VIAS_SEND, VIAS_STEPS, VIAS_USE_LOCATION,
} from '@/lib/participation/mailbox-texts';
import { ownPhraseProblem } from '@/lib/participation/phrase';
import { EMERGENCY_LEAD, EMERGENCY_REST } from '@/lib/participation/notices';
import type { PublicAuthority } from '@/lib/web/site-settings';
import type { Territory } from '@/lib/web/public';
import { cn } from '@/lib/cn';
import { clearMailboxIntent, peekMailboxIntent } from './mailbox-intent';
import { anotherPhrase, sendMailbox, similarRoad, solveProof, startSend, uploadPhoto } from './mailbox-client';
import { MailboxReceipt, type UploadState } from './mailbox-receipt';
import { AuthoritiesNotice, ChoiceRows, PlaceFields } from './mailbox-parts';
import { FilePicker, type PickedFile } from './file-picker';
import { PrivacyCheck } from './contact-fields';
import { Turnstile } from './turnstile';
import { Btn, FieldBox, FieldError, describedBy, inputStyle } from './kit';
import type { Point } from './form-core';

// The three mailboxes on the one neutral page /atencion/buzones (decision 3 of 03/12/2026): the chooser (the three
// doors) and the three forms in one bundle. The door the person chose lives only in this component's state: never in
// the address, the title, the history or storage (a door of the home or the menu sets the one-shot intent,
// mailbox-intent.ts, read here once). Leaflet loads only for the Reporte de vías. Every step talks to the one endpoint
// (mailbox-client.ts) with the mailbox only in the body. Nothing is kept as a draft: what is written lives in memory
// (the corruption mailbox has «Copiar lo que escribí» when a send fails).

const MapPicker = dynamic(() => import('./map-picker'), {
  ssr: false,
  loading: () => <p className="border border-border bg-surface-2 p-6 text-center text-[15px] text-text-2">Cargando el mapa…</p>,
});

export type MailboxCatalogProps = {
  municipalities: Territory[];
  categories: Record<DoorMailbox, { id: string; slug: string; name: string }[]>;
};

type Props = {
  catalog: MailboxCatalogProps;
  demo: boolean;
  turnstileSiteKey: string | null;
  maxFileBytes: number;
  authorities: PublicAuthority[];
};

export function MailboxesApp(props: Props) {
  // The door tapped on the home or the menu (a soft navigation keeps this module's memory); a new tab or a reload
  // finds none and shows the chooser.
  const [open, setOpen] = useState<DoorMailbox | null>(() => peekMailboxIntent());
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    clearMailboxIntent();
    // The doors answer from here on (the page is the browser's): the tests wait for it on a slow machine.
    top.current?.setAttribute('data-mailboxes-ready', '1');
  }, []);
  const choose = (m: DoorMailbox | null) => {
    setOpen(m);
    window.scrollTo({ top: 0 });
  };
  return (
    <div ref={top} className="flex flex-col gap-8">
      {open ? <MailboxForm key={open} mailbox={open} {...props} onBack={() => choose(null)} /> : <Chooser onChoose={choose} />}
    </div>
  );
}

// --- The chooser -----------------------------------------------------------------------------------------------------

function Chooser({ onChoose }: { onChoose: (m: DoorMailbox) => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  return (
    <div className="flex flex-col gap-8">
      <header className="flex max-w-3xl flex-col gap-3">
        <h1 ref={heading} tabIndex={-1} className="text-[2rem] leading-[1.1] tracking-tight text-text outline-none sm:text-5xl">
          Buzones
        </h1>
        <p className="text-lg leading-relaxed text-text-2">Elija el buzón. No necesita registrarse.</p>
      </header>
      <ul className="flex flex-col border-t border-border" aria-label="Buzones">
        {DOOR_MAILBOXES.map((m) => (
          <li key={m} className="border-b border-border">
            <button
              type="button"
              onClick={() => onChoose(m)}
              className="group flex min-h-[72px] w-full items-center justify-between gap-4 px-1 py-4 text-left hover:bg-surface-2"
              data-door={m}
            >
              <span className="flex flex-col gap-1">
                <span className="text-2xl leading-tight text-text sm:text-3xl">{MAILBOX_NAME[m]}</span>
                <span className="text-[15px] text-text-2">{MAILBOX_HINT[m]}</span>
              </span>
              <ArrowRight className="h-6 w-6 shrink-0 text-text transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <OtherRows />
    </div>
  );
}

/** Under the doors: «Consultar mi solicitud», the two visible procedures, then «Otros trámites». */
export function OtherRows() {
  const visible = OTHER_PROCEDURES.filter((o) => o.underDoors);
  const inside = OTHER_PROCEDURES.filter((o) => !o.underDoors);
  return (
    <nav aria-label="Más trámites" className="flex flex-col border-t border-border text-base">
      <a href="/atencion/consultar" className="flex min-h-12 items-center justify-between border-b border-border px-1 py-3 text-text underline-offset-4 hover:underline">
        Consultar mi solicitud <ArrowRight className="h-5 w-5" aria-hidden />
      </a>
      {visible.map((o) => (
        <a key={o.type} href={o.href} className="flex min-h-12 items-center justify-between border-b border-border px-1 py-3 text-text underline-offset-4 hover:underline">
          {o.label} <ArrowRight className="h-5 w-5" aria-hidden />
        </a>
      ))}
      <details className="border-b border-border">
        <summary className="flex min-h-12 cursor-pointer items-center px-1 py-3 text-text">{OTHER_PROCEDURES_LABEL}</summary>
        <ul className="flex flex-col pb-2 pl-4">
          {inside.map((o) => (
            <li key={o.type}>
              <a href={o.href} className="flex min-h-11 items-center text-text underline underline-offset-4">
                {o.label}
              </a>
            </li>
          ))}
        </ul>
      </details>
      <p className="px-1 py-4 text-[15px] leading-relaxed text-text-2">
        <span className="font-semibold text-text">{EMERGENCY_LEAD}</span> {EMERGENCY_REST}
      </p>
    </nav>
  );
}

// --- One mailbox's form ------------------------------------------------------------------------------------------------

type StartOk = { key: string; fillToken: string; challenge: ProofOfWorkChallenge; phrase: GeneratedPhrase };

type Values = {
  categoryId: string;
  forWhom: string;
  what: string;
  detail: string;
  municipalityId: string;
  parishId: string;
  sector: string;
  point: Point | null;
  when: string;
  anonymous: boolean;
  wantsContact: boolean;
  name: string;
  email: string;
  phone: string;
  privacy: boolean;
  demoCheck: boolean;
};
const EMPTY: Values = {
  categoryId: '', forWhom: '', what: '', detail: '', municipalityId: '', parishId: '', sector: '', point: null, when: '', anonymous: false,
  wantsContact: false, name: '', email: '', phone: '', privacy: false, demoCheck: false,
};

const LEAD: Record<DoorMailbox, string> = { ayudas: AYUDAS_LEAD, vias: VIAS_LEAD, corrupcion: CORRUPCION_LEAD };
const STEPS: Record<DoorMailbox, readonly string[]> = { ayudas: AYUDAS_STEPS, vias: VIAS_STEPS, corrupcion: CORRUPCION_STEPS };
const SEND_LABEL: Record<DoorMailbox, string> = { ayudas: AYUDAS_SEND, vias: VIAS_SEND, corrupcion: CORRUPCION_SEND };
const DEMO_FILES_NOTE = 'En la versión de prueba no se guardan las fotos del Buzón de corrupción.';
const PHOTOS_HINT = 'Fotos JPG, PNG o WebP. A cada foto se le borran los datos ocultos antes de enviarla.';

const len = (s: string) => s.trim().length;
const round = (n: number) => Math.round(n * 1e5) / 1e5;

function MailboxForm({ mailbox, catalog, demo, turnstileSiteKey, maxFileBytes, authorities, onBack }: Props & { mailbox: DoorMailbox; onBack: () => void }) {
  const corruption = mailbox === 'corrupcion';
  const categories = catalog.categories[mailbox];
  const [step, setStep] = useState(corruption ? 0 : 1);
  const [v, setV] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [start, setStart] = useState<StartOk | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [phrase, setPhrase] = useState<PhraseChoice | null>(null);
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [similarRes, setSimilarRes] = useState<{ for: string; n: SimilarCount; answer: 'join' | 'other' | null } | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [copied, setCopied] = useState('');
  const [geo, setGeo] = useState<'idle' | 'asking' | 'denied' | 'failed'>('idle');
  const [receipt, setReceipt] = useState<{ code: string; phrase: string; token: string | null; uploads: UploadState[] } | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const fileStore = useRef(new Map<string, File>());
  const set = useCallback((p: Partial<Values>) => setV((x) => ({ ...x, ...p })), []);

  // «Empezar»: the send's key, its sealed code, the proof-of-work challenge and a suggested phrase, from the server.
  const begin = useCallback(async () => {
    setStartError(null);
    const r = await startSend();
    if (r.ok) setStart({ key: r.key, fillToken: r.fillToken, challenge: r.challenge, phrase: r.phrase });
    else setStartError(r.error);
    return r.ok ? r : null;
  }, []);
  useEffect(() => {
    let live = true;
    void startSend().then((r) => {
      if (!live) return;
      if (r.ok) setStart({ key: r.key, fillToken: r.fillToken, challenge: r.challenge, phrase: r.phrase });
      else setStartError(r.error);
    });
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    heading.current?.focus();
  }, [step, receipt]);

  // «¿Se suma?» (vías): once there is a category and a point.
  const similarFor = v.categoryId && v.point ? `${v.categoryId}|${v.point.lat}|${v.point.lng}` : '';
  const similar = similarRes && similarRes.for === similarFor ? similarRes : null;
  const setSimilar = (x: { n: SimilarCount; answer: 'join' | 'other' | null }) => setSimilarRes({ for: similarFor, ...x });
  useEffect(() => {
    if (mailbox !== 'vias' || !start || !similarFor || !v.point) return;
    let live = true;
    const asked = similarFor;
    void similarRoad(start.key, start.fillToken, v.categoryId, v.point).then((r) => {
      if (live) setSimilarRes(r.ok && r.similar !== 0 ? { for: asked, n: r.similar, answer: null } : null);
    });
    return () => {
      live = false;
    };
    // Only when the category or the point changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [similarFor, start?.key]);

  const total = 3;
  const stepTitle = step === 0 ? MAILBOX_NAME[mailbox] : STEPS[mailbox][step - 1];

  function check(s: number): Record<string, string> {
    const e: Record<string, string> = {};
    if (mailbox === 'ayudas') {
      if (s === 1 && !v.categoryId) e.categoryId = 'Elija qué necesita.';
      if (s === 1 && !v.forWhom) e.forWhom = 'Indique para quién es.';
      if (s === 2 && (len(v.what) < 3 || len(v.what) > 140)) e.what = 'Escriba lo que pide en 3 a 140 caracteres.';
      if (s === 2 && len(v.detail) > 3800) e.detail = 'Admite hasta 3800 caracteres.';
      if (s === 2 && !v.municipalityId) e.municipalityId = 'Elija el municipio.';
    }
    if (mailbox === 'vias') {
      if (s === 1 && !v.municipalityId) e.municipalityId = 'Elija el municipio.';
      if (s === 2 && !v.categoryId) e.categoryId = 'Elija qué pasa.';
      if (s === 2 && (len(v.what) < 3 || len(v.what) > 140)) e.what = 'Describa el problema en 3 a 140 caracteres.';
    }
    if (corruption) {
      if (s === 0 && demo && !v.demoCheck) e.demoCheck = 'Marque la casilla para empezar.';
      if (s === 1 && !v.categoryId) e.categoryId = 'Elija qué pasó.';
      if (s === 1 && (len(v.detail) < 10 || len(v.detail) > 3900)) e.detail = 'Cuéntelo en 10 a 3900 caracteres.';
      if (s === 2 && !v.municipalityId) e.municipalityId = 'Elija el municipio.';
      if (s === 3 && v.wantsContact && !v.email.trim() && !v.phone.trim()) e.contact = 'Escriba un correo o un teléfono, o desmarque «Quiero dejar un contacto».';
    }
    if (s === 3) {
      if (!phrase || !phrase.text.trim()) e.phrase = `Escriba su frase clave o toque «${PHRASE_SUGGEST}».`;
      else if (phrase.kind === 'own') {
        const p = ownPhraseProblem(phrase.text, [v.email, v.phone, v.name]);
        if (p) e.phrase = p;
      }
      if (!v.privacy) e.privacyAccepted = 'Para enviar, debe aceptar el aviso de privacidad.';
      if (v.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.contact = 'Revise el correo electrónico.';
      if (v.phone.trim() && !/^\+?[0-9 ()-]{7,20}$/.test(v.phone.trim())) e.contact = 'Revise el teléfono. Use solo números, con el código de área.';
    }
    return e;
  }

  function next() {
    const e = check(step);
    setErrors(e);
    if (Object.keys(e).length) {
      document.getElementById(`f-${Object.keys(e)[0]}`)?.focus();
      return;
    }
    setStep((s) => Math.min(total, s + 1));
  }

  function back() {
    setErrors({});
    if (step <= (corruption ? 0 : 1)) onBack();
    else setStep((s) => s - 1);
  }

  async function suggest() {
    if (!start) return;
    if (!phrase || phrase.kind === 'own') {
      setPhrase({ kind: 'generated', text: start.phrase.text, token: start.phrase.token });
      return;
    }
    const r = await anotherPhrase(start.key, start.fillToken);
    if (r.ok) setPhrase({ kind: 'generated', text: r.phrase.text, token: r.phrase.token });
  }

  function request() {
    const cat = categories.find((c) => c.id === v.categoryId);
    const contact =
      (corruption ? v.wantsContact : !v.anonymous) && (v.name.trim() || v.email.trim() || v.phone.trim())
        ? { name: v.name.trim(), email: v.email.trim(), phone: v.phone.trim(), channel: v.email.trim() ? 'email' : v.phone.trim() ? 'phone' : 'none' }
        : null;
    const base = { municipalityId: v.municipalityId || null, parishId: v.parishId || null, sector: v.sector.trim(), locationReference: '', eventDate: null, linkedItemId: null, publishNameConsent: false, privacyAccepted: true, anonymous: !contact, contact };
    if (mailbox === 'ayudas') {
      const who = AYUDAS_FOR_WHOM.find((o) => o.value === v.forWhom)?.label ?? '';
      const text = [v.detail.trim() || v.what.trim(), `Para quién: ${who}`].join('\n\n');
      return { ...base, type: 'peticion', categoryId: v.categoryId, title: v.what.trim(), description: text, point: null, locationConsent: false };
    }
    if (mailbox === 'vias') {
      const line = v.what.trim();
      return { ...base, type: 'reporte', categoryId: v.categoryId, title: line, description: line.length >= 10 ? line : `Reporte de vías: ${line}`, point: v.point, locationConsent: !!v.point };
    }
    const when = CORRUPCION_WHEN.find((o) => o.value === v.when)?.label;
    const text = when ? `${v.detail.trim()}\n\nCuándo: ${when}` : v.detail.trim();
    return { ...base, type: 'denuncia', categoryId: v.categoryId, title: cat?.name ?? 'Denuncia', description: text, point: null, locationConsent: false };
  }

  async function send() {
    const e = check(3);
    setErrors(e);
    setFormError(null);
    if (Object.keys(e).length) {
      document.getElementById(`f-${Object.keys(e)[0]}`)?.focus();
      return;
    }
    setSending(true);
    try {
      const s = start ?? (await begin());
      if (!s) {
        setFormError('No se pudo preparar el envío. Revise la señal e intente de nuevo.');
        return;
      }
      const proof = await solveProof(s.challenge);
      const r = await sendMailbox({
        paso: 'enviar', buzon: mailbox, key: s.key, fillToken: s.fillToken, proof, turnstile: token, phrase: phrase!, sumarse: similar?.answer === 'join',
        request: request() as never,
      });
      if (!r.ok) {
        setFormError(r.error);
        if (r.field) setErrors({ [r.field === 'contact' ? 'contact' : r.field]: r.error });
        setTurnstileReset((n) => n + 1);
        return;
      }
      for (const f of files) fileStore.current.set(f.id, f.file);
      const uploads: UploadState[] = r.uploadToken ? files.map((f) => ({ id: f.id, name: f.file.name, status: 'pending' as const })) : [];
      setReceipt({ code: r.reference, phrase: phrase!.text, token: r.uploadToken, uploads });
      // What was written leaves this form's memory once the receipt is shown.
      setV(EMPTY);
      setFiles([]);
    } finally {
      setSending(false);
    }
  }

  // The photos of a saved send, one at a time, with the receipt's upload token.
  useEffect(() => {
    if (!receipt?.token) return;
    const nextFile = receipt.uploads.find((u) => u.status === 'pending');
    if (!nextFile || receipt.uploads.some((u) => u.status === 'uploading')) return;
    const file = fileStore.current.get(nextFile.id);
    const mark = (patch: Partial<UploadState>) =>
      setReceipt((x) => (x ? { ...x, uploads: x.uploads.map((u) => (u.id === nextFile.id ? { ...u, ...patch } : u)) } : x));
    if (!file) {
      mark({ status: 'failed', error: 'Elija la foto de nuevo.' });
      return;
    }
    mark({ status: 'uploading' });
    void uploadPhoto(receipt.token, file).then((res) => {
      if (res.ok) {
        fileStore.current.delete(nextFile.id);
        mark({ status: 'done', error: undefined });
      } else mark({ status: 'failed', error: res.error });
    });
  }, [receipt]);

  async function copyWritten() {
    try {
      await navigator.clipboard.writeText(v.detail);
      setCopied('Se copió lo que escribió.');
    } catch {
      setCopied('No se pudo copiar.');
    }
  }

  function locateMe() {
    if (!('geolocation' in navigator)) {
      setGeo('failed');
      return;
    }
    setGeo('asking');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeo('idle');
        set({ point: { lat: round(pos.coords.latitude), lng: round(pos.coords.longitude) } });
      },
      (err) => setGeo(err.code === err.PERMISSION_DENIED ? 'denied' : 'failed'),
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
    );
  }

  if (receipt) {
    return (
      <div className="flex max-w-3xl flex-col gap-6">
        <p className="text-sm uppercase tracking-[0.08em] text-text-2">{MAILBOX_NAME[mailbox]}</p>
        <MailboxReceipt
          code={receipt.code}
          phrase={receipt.phrase}
          corruption={corruption}
          authorities={authorities}
          uploads={receipt.uploads}
          note={corruption && demo && !receipt.token && files.length === 0 ? DEMO_FILES_NOTE : null}
          onRetry={(id) => setReceipt((x) => (x ? { ...x, uploads: x.uploads.map((u) => (u.id === id ? { ...u, status: 'pending' } : u)) } : x))}
        />
      </div>
    );
  }

  const off = corruption ? 'off' : undefined;
  const catOptions = categories.map((c) => ({ value: c.id, label: c.name }));
  return (
    <form
      className="flex max-w-3xl flex-col gap-8"
      noValidate
      autoComplete={off}
      onSubmit={(e) => {
        e.preventDefault();
        if (step < total) next();
        else void send();
      }}
    >
      <header className="flex flex-col gap-3">
        <h1 className="text-[2rem] leading-[1.1] tracking-tight text-text sm:text-5xl">{MAILBOX_NAME[mailbox]}</h1>
        <p className="text-lg leading-relaxed text-text-2">{LEAD[mailbox]}</p>
      </header>

      {step === 0 ? (
        <CorruptionIntro authorities={authorities} demo={demo} checked={v.demoCheck} onCheck={(c) => set({ demoCheck: c })} error={errors.demoCheck} />
      ) : (
        <div className="flex flex-col gap-1">
          <p className="text-[15px] text-text-2">
            Paso {step} de {total}
          </p>
          <h2 ref={heading} tabIndex={-1} className="text-2xl leading-tight text-text outline-none sm:text-3xl">
            {stepTitle}
          </h2>
        </div>
      )}

      {formError ? (
        <div role="alert" className="flex flex-col gap-3 border-2 border-danger bg-danger-soft p-4 text-text">
          <p className="font-semibold text-danger">{formError}</p>
          {corruption && v.detail ? (
            <div className="flex flex-wrap items-center gap-3">
              <Btn tone="soft" size="sm" onClick={copyWritten}>
                <ClipboardCopy className="h-4 w-4" aria-hidden /> {CORRUPCION_COPY_TEXT}
              </Btn>
              <span role="status" className="text-[15px]">
                {copied}
              </span>
            </div>
          ) : null}
        </div>
      ) : null}
      {startError && step > 0 ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 border border-border bg-surface-2 p-4 text-[15px]">
          {startError}
          <Btn tone="soft" size="sm" onClick={() => void begin()}>
            Intentar de nuevo
          </Btn>
        </div>
      ) : null}

      {/* --- Buzón de ayudas --- */}
      {mailbox === 'ayudas' && step === 1 ? (
        <>
          <ChoiceRows id="f-categoryId" legend="¿Qué necesita?" name="categoria" options={catOptions} value={v.categoryId} onChange={(x) => set({ categoryId: x })} error={errors.categoryId} />
          <ChoiceRows id="f-forWhom" legend={AYUDAS_FOR_WHOM_LABEL} name="para" options={AYUDAS_FOR_WHOM} value={v.forWhom} onChange={(x) => set({ forWhom: x })} error={errors.forWhom} />
        </>
      ) : null}
      {mailbox === 'ayudas' && step === 2 ? (
        <>
          <TextField id="f-what" label={AYUDAS_WHAT_LABEL} value={v.what} onChange={(x) => set({ what: x })} error={errors.what} max={140} />
          <TextArea id="f-detail" label={AYUDAS_MORE_LABEL} optional value={v.detail} onChange={(x) => set({ detail: x })} error={errors.detail} max={3800} />
          <PlaceFields municipalities={catalog.municipalities} municipalityId={v.municipalityId} parishId={v.parishId} sector={v.sector} onChange={set} errors={errors} />
          <FilePicker id="f-attachments" files={files} onChange={setFiles} maxBytes={maxFileBytes} label="Fotos" hint={`${PHOTOS_HINT} Hasta 3. ${AYUDAS_PHOTOS_NOTE}`} photosOnly maxFiles={3} />
        </>
      ) : null}

      {/* --- Reporte de vías --- */}
      {mailbox === 'vias' && step === 1 ? (
        <>
          <div className="flex flex-col gap-3" id="f-point" tabIndex={-1}>
            <p className="text-[15px] leading-relaxed text-text-2">{VIAS_MAP_HELP}</p>
            <MapPicker point={v.point} onPick={(p) => set({ point: p })} twoFinger label="Mapa para marcar el lugar del problema de la vía." />
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <Btn tone="soft" size="sm" onClick={locateMe} disabled={geo === 'asking'}>
                <LocateFixed className="h-5 w-5" aria-hidden />
                {geo === 'asking' ? 'Buscando su ubicación…' : VIAS_USE_LOCATION}
              </Btn>
              {v.point ? (
                <Btn tone="ghost" size="sm" onClick={() => set({ point: null })}>
                  <Trash2 className="h-4 w-4" aria-hidden /> Quitar el punto
                </Btn>
              ) : null}
            </div>
            <p aria-live="polite" className="text-[15px] text-text">
              {geo === 'denied' ? 'No se autorizó el uso de su ubicación. Puede marcar el punto en el mapa.' : geo === 'failed' ? 'No fue posible obtener su ubicación. Puede marcar el punto en el mapa.' : v.point ? 'Punto marcado.' : ''}
            </p>
            <p className="border-l-4 border-border pl-4 text-[15px] leading-relaxed text-text" data-consent>
              {VIAS_POINT_CONSENT}
            </p>
          </div>
          <PlaceFields municipalities={catalog.municipalities} municipalityId={v.municipalityId} parishId={v.parishId} sector={v.sector} onChange={set} errors={errors} />
        </>
      ) : null}
      {mailbox === 'vias' && step === 2 ? (
        <>
          <ChoiceRows id="f-categoryId" legend="¿Qué pasa?" name="categoria" options={catOptions} value={v.categoryId} onChange={(x) => set({ categoryId: x })} error={errors.categoryId} />
          <TextField id="f-what" label={VIAS_LINE_LABEL} value={v.what} onChange={(x) => set({ what: x })} error={errors.what} max={140} />
          <FilePicker id="f-attachments" files={files} onChange={setFiles} maxBytes={maxFileBytes} label="Foto" hint={`${PHOTOS_HINT} Una foto.`} photosOnly maxFiles={1} />
          {similar ? (
            <fieldset className="flex flex-col gap-3 border border-border bg-surface-2 p-4" data-similar>
              <legend className="sr-only">¿Se suma?</legend>
              <p className="text-lg text-text">{similarOfferText(similar.n as Exclude<SimilarCount, 0>)}</p>
              <div className="flex flex-col gap-2 sm:flex-row">
                {(['join', 'other'] as const).map((a) => (
                  <label key={a} className={cn('flex min-h-12 cursor-pointer items-center gap-3 border border-border bg-surface px-4 py-2', similar.answer === a && 'border-text')}>
                    <input type="radio" name="sumarse" checked={similar.answer === a} onChange={() => setSimilar({ ...similar, answer: a })} className="size-5 accent-accent" />
                    {a === 'join' ? SIMILAR_JOIN_LABEL : SIMILAR_OTHER_LABEL}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}
        </>
      ) : null}

      {/* --- Buzón de corrupción --- */}
      {corruption && step === 1 ? (
        <>
          <ChoiceRows id="f-categoryId" legend="¿Qué pasó?" name="categoria" options={catOptions} value={v.categoryId} onChange={(x) => set({ categoryId: x })} error={errors.categoryId} />
          <TextArea id="f-detail" label={CORRUPCION_TEXT_LABEL} hint={CORRUPCION_NO_NAME} value={v.detail} onChange={(x) => set({ detail: x })} error={errors.detail} max={3900} autoOff />
          <ChoiceRows id="f-when" legend={CORRUPCION_WHEN_LABEL} name="cuando" options={CORRUPCION_WHEN} value={v.when} onChange={(x) => set({ when: x })} />
        </>
      ) : null}
      {corruption && step === 2 ? (
        <>
          <PlaceFields municipalities={catalog.municipalities} municipalityId={v.municipalityId} parishId={v.parishId} sector={v.sector} onChange={set} errors={errors} sectorLabel="Sector" autoOff />
          {demo ? (
            <p className="border-l-4 border-border pl-4 text-[15px] text-text">{DEMO_FILES_NOTE}</p>
          ) : (
            <FilePicker id="f-attachments" files={files} onChange={setFiles} maxBytes={maxFileBytes} label="Fotos de las pruebas" hint={`${PHOTOS_HINT} Hasta 3. Tómele fotos a las páginas de un documento.`} photosOnly maxFiles={3} />
          )}
        </>
      ) : null}

      {/* --- Contact, phrase and send (the three) --- */}
      {step === 3 ? (
        <>
          {corruption ? (
            <div className="flex flex-col gap-4">
              <label className="flex min-h-12 cursor-pointer items-start gap-3 border border-border bg-surface p-4">
                <input id="f-wantsContact" type="checkbox" checked={v.wantsContact} onChange={(e) => set(e.currentTarget.checked ? { wantsContact: true } : { wantsContact: false, name: '', email: '', phone: '' })} className="mt-0.5 size-5 shrink-0 accent-accent" />
                <span>
                  <span className="block font-semibold text-text">{CORRUPCION_CONTACT_CHECK}</span>
                  <span className="block text-[15px] text-text-2">{CORRUPCION_CONTACT_NOTE}</span>
                </span>
              </label>
              {v.wantsContact ? <ContactInputs v={v} set={set} error={errors.contact} autoOff /> : null}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <p className="text-lg font-semibold text-text">Contacto (opcional)</p>
              <label className="flex min-h-12 cursor-pointer items-start gap-3 border border-border bg-surface p-4">
                <input id="f-anonymous" type="checkbox" checked={v.anonymous} onChange={(e) => set(e.currentTarget.checked ? { anonymous: true, name: '', email: '', phone: '' } : { anonymous: false })} className="mt-0.5 size-5 shrink-0 accent-accent" />
                <span>
                  <span className="block font-semibold text-text">Enviar como anónimo</span>
                  <span className="block text-[15px] text-text-2">Sin contacto, solo podrá seguir el caso con su código y su frase.</span>
                </span>
              </label>
              {!v.anonymous ? <ContactInputs v={v} set={set} error={errors.contact} /> : null}
            </div>
          )}
          <PhraseField phrase={phrase} onChange={setPhrase} onSuggest={suggest} ready={!!start} error={errors.phrase} />
          <PrivacyCheck checked={v.privacy} onChange={(c) => set({ privacy: c })} error={errors.privacyAccepted} />
          {turnstileSiteKey ? <Turnstile siteKey={turnstileSiteKey} onToken={setToken} resetKey={turnstileReset} /> : null}
        </>
      ) : null}

      <div className="flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:justify-between">
        <Btn tone="outline" size="md" onClick={back}>
          <ArrowLeft className="h-5 w-5" aria-hidden /> {step <= (corruption ? 0 : 1) ? 'Volver a los buzones' : 'Atrás'}
        </Btn>
        {step === 0 ? (
          <Btn type="submit" tone="action" size="lg">
            {CORRUPCION_START} <ArrowRight className="h-5 w-5" aria-hidden />
          </Btn>
        ) : step < total ? (
          <Btn type="submit" tone="action" size="lg">
            Siguiente <ArrowRight className="h-5 w-5" aria-hidden />
          </Btn>
        ) : (
          <Btn type="submit" tone="action" size="lg" disabled={sending}>
            <Send className="h-5 w-5" aria-hidden /> {sending ? 'Enviando…' : SEND_LABEL[mailbox]}
          </Btn>
        )}
      </div>
    </form>
  );
}

function CorruptionIntro({ authorities, demo, checked, onCheck, error }: { authorities: PublicAuthority[]; demo: boolean; checked: boolean; onCheck: (c: boolean) => void; error?: string }) {
  return (
    <div className="flex flex-col gap-6" data-intro>
      <p className="border-l-4 border-text pl-4 text-lg leading-relaxed text-text">{CORRUPCION_BEFORE}</p>
      <ul className="flex flex-col border-t border-border">
        {CORRUPCION_PROMISES.map((p) => (
          <li key={p} className="border-b border-border py-4 text-base leading-relaxed text-text">
            {p}
          </li>
        ))}
      </ul>
      <p className="text-base leading-relaxed text-text">{CORRUPCION_FOLLOW}</p>
      <div className="bg-charcoal p-5 text-on-charcoal">
        <AuthoritiesNotice authorities={authorities} onDeep />
      </div>
      {demo ? (
        <div className="flex flex-col gap-1">
          <label className={cn('flex min-h-12 cursor-pointer items-start gap-3 border p-4', error ? 'border-danger bg-danger-soft' : 'border-border bg-surface')}>
            <input id="f-demoCheck" type="checkbox" checked={checked} onChange={(e) => onCheck(e.currentTarget.checked)} aria-invalid={error ? true : undefined} aria-describedby={error ? 'f-demoCheck-error' : undefined} className="mt-0.5 size-5 shrink-0 accent-accent" />
            <span className="text-base text-text">{DEMO_CORRUPTION_CHECK}</span>
          </label>
          {error ? <FieldError id="f-demoCheck-error">{error}</FieldError> : null}
        </div>
      ) : null}
    </div>
  );
}

function ContactInputs({ v, set, error, autoOff = false }: { v: Values; set: (p: Partial<Values>) => void; error?: string; autoOff?: boolean }) {
  return (
    <div id="f-contact" tabIndex={-1} className="flex flex-col gap-4 outline-none">
      <FieldBox id="f-contact-name" label="Nombre" optional>
        <input id="f-contact-name" className={inputStyle} value={v.name} maxLength={120} autoComplete={autoOff ? 'off' : 'name'} onChange={(e) => set({ name: e.currentTarget.value })} />
      </FieldBox>
      <FieldBox id="f-contact-email" label="Correo electrónico" optional>
        <input id="f-contact-email" type="email" inputMode="email" className={inputStyle} value={v.email} maxLength={254} autoComplete={autoOff ? 'off' : 'email'} onChange={(e) => set({ email: e.currentTarget.value })} />
      </FieldBox>
      <FieldBox id="f-contact-phone" label="Teléfono" optional>
        <input id="f-contact-phone" type="tel" inputMode="tel" className={inputStyle} value={v.phone} maxLength={40} autoComplete={autoOff ? 'off' : 'tel'} onChange={(e) => set({ phone: e.currentTarget.value })} />
      </FieldBox>
      {error ? <FieldError id="f-contact-error">{error}</FieldError> : null}
    </div>
  );
}

function PhraseField({ phrase, onChange, onSuggest, ready, error }: { phrase: PhraseChoice | null; onChange: (p: PhraseChoice) => void; onSuggest: () => void; ready: boolean; error?: string }) {
  const generated = phrase?.kind === 'generated';
  return (
    <div className="flex flex-col gap-3">
      <FieldBox id="f-phrase" label={PHRASE_LABEL} hint={PHRASE_HINT} error={error}>
        <input
          id="f-phrase"
          className={`${inputStyle} text-lg`}
          value={phrase?.text ?? ''}
          maxLength={200}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          onChange={(e) => onChange({ kind: 'own', text: e.currentTarget.value })}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy('f-phrase', { hint: true, error })}
        />
      </FieldBox>
      <div className="flex flex-wrap gap-3">
        <Btn tone="soft" size="sm" onClick={onSuggest} disabled={!ready}>
          {generated ? <RefreshCw className="h-4 w-4" aria-hidden /> : <Sparkles className="h-4 w-4" aria-hidden />}
          {generated ? PHRASE_ANOTHER : PHRASE_SUGGEST}
        </Btn>
      </div>
    </div>
  );
}

function TextField({ id, label, value, onChange, error, max, hint }: { id: string; label: ReactNode; value: string; onChange: (v: string) => void; error?: string; max: number; hint?: string }) {
  return (
    <FieldBox id={id} label={label} hint={hint} error={error}>
      <input
        id={id}
        className={inputStyle}
        value={value}
        maxLength={max}
        onChange={(e) => onChange(e.currentTarget.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, { hint, error })}
      />
    </FieldBox>
  );
}

function TextArea({
  id, label, value, onChange, error, max, hint, optional, autoOff,
}: { id: string; label: ReactNode; value: string; onChange: (v: string) => void; error?: string; max: number; hint?: string; optional?: boolean; autoOff?: boolean }) {
  return (
    <FieldBox id={id} label={label} hint={hint} error={error} optional={optional}>
      <textarea
        id={id}
        className={`${inputStyle} min-h-40`}
        value={value}
        maxLength={max}
        rows={6}
        autoComplete={autoOff ? 'off' : undefined}
        onChange={(e) => onChange(e.currentTarget.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, { hint, error })}
      />
    </FieldBox>
  );
}
