'use client';

import { useActionState } from 'react';
import { sendMailboxWithoutJs, type NoJsMailboxState } from '@/lib/actions/participation-mailbox-actions';
import {
  AYUDAS_FOR_WHOM, AYUDAS_FOR_WHOM_LABEL, AYUDAS_MORE_LABEL, AYUDAS_WHAT_LABEL, CORRUPCION_CONTACT_CHECK, CORRUPCION_NO_NAME, CORRUPCION_TEXT_LABEL,
  CORRUPCION_WHEN, CORRUPCION_WHEN_LABEL, DEMO_CORRUPTION_CHECK, PHRASE_LABEL, RECEIPT_CODE_LABEL, RECEIPT_DONE, RECEIPT_PAPER, RECEIPT_PHRASE_LABEL,
  RECEIPT_SHOW, RECEIPT_TITLE, RECEIPT_WHERE, VIAS_LINE_LABEL,
} from '@/lib/participation/mailbox-texts';
import { MAILBOX_NAME, type DoorMailbox } from '@/lib/participation/mailboxes';
import type { Territory } from '@/lib/web/public';
import { inputStyle } from './kit';

// One mailbox's form without JavaScript (decision 3 of 03/12/2026), inside its <details> on /atencion/buzones: plain
// fields, the phrase the server suggested for this visit (or the person's own), and the receipt rendered by the server
// in the answer. Photos and the map need JavaScript.

type Props = {
  mailbox: DoorMailbox;
  categories: { id: string; name: string }[];
  municipalities: Territory[];
  start: { key: string; fillToken: string; phrase: { text: string; token: string } } | null;
  demo: boolean;
  turnstileOn: boolean;
};

const label = 'flex flex-col gap-2 text-base font-semibold text-text';

export function MailboxNoJsForm({ mailbox, categories, municipalities, start, demo, turnstileOn }: Props) {
  const [state, action] = useActionState<NoJsMailboxState, FormData>(sendMailboxWithoutJs, null);
  if (state?.status === 'sent' && state.buzon === mailbox) {
    return (
      <section className="flex flex-col gap-4" data-receipt>
        <h3 className="text-2xl text-text">{RECEIPT_TITLE}</h3>
        <p className="text-[15px] text-text-2">{RECEIPT_CODE_LABEL}</p>
        <p className="break-all font-mono text-2xl text-text">{state.code}</p>
        <details>
          <summary className="min-h-11 cursor-pointer text-text">
            {RECEIPT_PHRASE_LABEL}: ••••• {RECEIPT_SHOW}
          </summary>
          <p className="mt-2 text-xl text-text">{state.phrase}</p>
        </details>
        <p className={mailbox === 'corrupcion' ? 'bg-charcoal p-4 text-on-charcoal' : 'text-text'}>{RECEIPT_PAPER}</p>
        <p className="text-[15px] text-text-2">{RECEIPT_WHERE}</p>
        <a href="/atencion" className="inline-flex min-h-12 items-center justify-center bg-action px-5 text-on-action">
          {RECEIPT_DONE}
        </a>
      </section>
    );
  }
  const err = state?.status === 'error' && state.buzon === mailbox ? state : null;
  const val = (k: string) => err?.values[k] ?? '';
  const corruption = mailbox === 'corrupcion';
  if (!start) return <p className="text-text">No se pudo preparar el formulario. Recargue la página.</p>;
  return (
    <form action={action} className="flex flex-col gap-5" autoComplete={corruption ? 'off' : undefined}>
      {err ? (
        <p role="alert" className="border-2 border-danger bg-danger-soft p-3 font-semibold text-danger">
          {err.error}
        </p>
      ) : null}
      <input type="hidden" name="buzon" value={mailbox} />
      <input type="hidden" name="key" value={start.key} />
      <input type="hidden" name="fillToken" value={start.fillToken} />
      <input type="hidden" name="phraseText" value={start.phrase.text} />
      <input type="hidden" name="phraseToken" value={start.phrase.token} />
      {corruption && demo ? (
        <label className="flex items-start gap-3 text-base text-text">
          <input type="checkbox" name="demoCheck" className="mt-1 size-5" required /> {DEMO_CORRUPTION_CHECK}
        </label>
      ) : null}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-base font-semibold text-text">{mailbox === 'ayudas' ? '¿Qué necesita?' : mailbox === 'vias' ? '¿Qué pasa?' : '¿Qué pasó?'}</legend>
        {categories.map((c) => (
          <label key={c.id} className="flex min-h-11 items-center gap-3 text-text">
            <input type="radio" name="categoryId" value={c.id} defaultChecked={val('categoryId') === c.id} required className="size-5" /> {c.name}
          </label>
        ))}
      </fieldset>
      {mailbox === 'ayudas' ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-base font-semibold text-text">{AYUDAS_FOR_WHOM_LABEL}</legend>
          {AYUDAS_FOR_WHOM.map((o) => (
            <label key={o.value} className="flex min-h-11 items-center gap-3 text-text">
              <input type="radio" name="forWhom" value={o.value} defaultChecked={val('forWhom') === o.value} className="size-5" /> {o.label}
            </label>
          ))}
        </fieldset>
      ) : null}
      {mailbox !== 'corrupcion' ? (
        <label className={label}>
          {mailbox === 'ayudas' ? AYUDAS_WHAT_LABEL : VIAS_LINE_LABEL}
          <input name="what" className={inputStyle} maxLength={140} minLength={3} required defaultValue={val('what')} />
        </label>
      ) : null}
      {mailbox !== 'vias' ? (
        <label className={label}>
          {mailbox === 'ayudas' ? AYUDAS_MORE_LABEL : CORRUPCION_TEXT_LABEL}
          {corruption ? <span className="text-[15px] font-normal text-text-2">{CORRUPCION_NO_NAME}</span> : null}
          <textarea name="detail" className={`${inputStyle} min-h-32`} maxLength={3800} minLength={corruption ? 10 : undefined} required={corruption} defaultValue={val('detail')} />
        </label>
      ) : null}
      {corruption ? (
        <label className={label}>
          {CORRUPCION_WHEN_LABEL}
          <select name="when" className={inputStyle} defaultValue={val('when')}>
            <option value="">Elija una opción</option>
            {CORRUPCION_WHEN.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <label className={label}>
        Municipio
        <select name="municipalityId" className={inputStyle} required defaultValue={val('municipalityId')}>
          <option value="">Elija el municipio</option>
          {municipalities.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </label>
      <label className={label}>
        {corruption ? 'Sector (opcional)' : 'Parroquia, sector o localidad (opcional)'}
        <input name="sector" className={inputStyle} maxLength={200} defaultValue={val('sector')} />
      </label>
      {corruption ? (
        <label className="flex items-start gap-3 text-base text-text">
          <input type="checkbox" name="wantsContact" className="mt-1 size-5" /> {CORRUPCION_CONTACT_CHECK}
        </label>
      ) : (
        <label className="flex items-start gap-3 text-base text-text">
          <input type="checkbox" name="anonymous" className="mt-1 size-5" /> Enviar como anónimo
        </label>
      )}
      <label className={label}>
        Correo electrónico (opcional)
        <input name="email" type="email" className={inputStyle} maxLength={254} defaultValue={val('email')} />
      </label>
      <label className={label}>
        Teléfono (opcional)
        <input name="phone" type="tel" className={inputStyle} maxLength={40} defaultValue={val('phone')} />
      </label>
      <div className="flex flex-col gap-2">
        <p className="text-base font-semibold text-text">{PHRASE_LABEL}</p>
        <p className="text-text">
          Frase sugerida: <strong className="font-semibold">{start.phrase.text}</strong>
        </p>
        <label className="flex flex-col gap-2 text-[15px] text-text-2">
          O escriba la suya (cinco palabras o más):
          <input name="ownPhrase" className={inputStyle} maxLength={200} autoComplete="off" defaultValue={val('ownPhrase')} />
        </label>
      </div>
      <label className="flex items-start gap-3 text-[15px] text-text">
        <input type="checkbox" name="privacyAccepted" required className="mt-1 size-5" /> Leí el aviso de privacidad y acepto el uso de mis datos para
        atender esta solicitud.
      </label>
      {turnstileOn ? <p className="text-[15px] text-text-2">La verificación de seguridad necesita JavaScript.</p> : null}
      <button type="submit" className="min-h-12 bg-action px-5 text-on-action">
        {mailbox === 'ayudas' ? 'Enviar' : mailbox === 'vias' ? 'Enviar reporte' : 'Enviar denuncia'}
      </button>
      <p className="sr-only">{MAILBOX_NAME[mailbox]}</p>
    </form>
  );
}
