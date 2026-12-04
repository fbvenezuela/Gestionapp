'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Eye, EyeOff } from 'lucide-react';
import { mailboxReceiptPdf } from '@/lib/participation/pdf';
import {
  RECEIPT_CODE_LABEL, RECEIPT_COPIED, RECEIPT_COPY, RECEIPT_DONE, RECEIPT_HIDE, RECEIPT_PAPER, RECEIPT_PDF, RECEIPT_PDF_NAME, RECEIPT_PDF_TITLE,
  RECEIPT_PHRASE_LABEL, RECEIPT_SHOW, RECEIPT_TITLE, RECEIPT_WHERE,
} from '@/lib/participation/mailbox-texts';
import type { PublicAuthority } from '@/lib/web/site-settings';
import { Btn } from './kit';
import { AuthoritiesNotice } from './mailbox-parts';

export type UploadState = { id: string; name: string; status: 'pending' | 'uploading' | 'done' | 'failed'; error?: string };

/**
 * The receipt of the three mailboxes (decision 5 of 03/12/2026), the same for all: the code, «Su frase: ••••• Mostrar»,
 * «Copiar el código» (the code only), «Descargar comprobante (PDF)» (made here: the code, where to consult and the generic
 * notices; never the phrase, a date or the category; «comprobante.pdf»). In the corruption mailbox a deep box says the
 * decision-1 sentence and the authorities. «Ya los anoté» wipes everything from memory (a full navigation) and goes to
 * /atencion. Nothing of it is kept in storage, the address or the history.
 */
export function MailboxReceipt({
  code, phrase, corruption, authorities, uploads, note, onRetry,
}: {
  code: string;
  phrase: string;
  corruption: boolean;
  authorities: PublicAuthority[];
  uploads: UploadState[];
  note?: string | null;
  onRetry?: (id: string) => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [show, setShow] = useState(false);
  const [said, setSaid] = useState('');

  useEffect(() => {
    heading.current?.focus();
  }, []);

  async function copy() {
    let ok = false;
    try {
      await navigator.clipboard.writeText(code);
      ok = true;
    } catch {
      ok = false;
    }
    setSaid(ok ? RECEIPT_COPIED : 'No se pudo copiar. Anote el código a mano.');
  }

  function download() {
    const bytes = mailboxReceiptPdf({ code, lookupUrl: `${window.location.origin}/atencion/consultar`, title: RECEIPT_PDF_TITLE, paper: RECEIPT_PAPER, where: RECEIPT_WHERE });
    const url = URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = RECEIPT_PDF_NAME;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
    setSaid('Comprobante descargado.');
  }

  function done() {
    // A full navigation: the code and the phrase leave this tab's memory with the page.
    window.location.replace('/atencion');
  }

  const going = uploads.some((u) => u.status === 'pending' || u.status === 'uploading');
  return (
    <section aria-labelledby="comprobante-titulo" className="flex flex-col gap-6" data-receipt>
      <h2 id="comprobante-titulo" ref={heading} tabIndex={-1} className="text-3xl leading-tight text-text outline-none sm:text-4xl">
        {RECEIPT_TITLE}
      </h2>
      <dl className="flex flex-col gap-5 border-y border-border py-6">
        <div className="flex flex-col gap-1">
          <dt className="text-[15px] text-text-2">{RECEIPT_CODE_LABEL}</dt>
          <dd className="break-all font-mono text-xl tracking-wide text-text sm:text-3xl sm:tracking-wider" data-code>
            {code}
          </dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="text-[15px] text-text-2">{RECEIPT_PHRASE_LABEL}</dt>
          <dd className="flex flex-wrap items-center gap-3 text-xl text-text">
            <span data-phrase aria-live="polite">{show ? phrase : '•••••'}</span>
            <Btn tone="soft" size="sm" onClick={() => setShow((s) => !s)} aria-pressed={show}>
              {show ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
              {show ? RECEIPT_HIDE : RECEIPT_SHOW}
            </Btn>
          </dd>
        </div>
      </dl>
      {corruption ? (
        <div className="flex flex-col gap-4 bg-charcoal p-5 text-on-charcoal sm:p-6" data-paper>
          <p className="text-lg leading-relaxed">{RECEIPT_PAPER}</p>
          <AuthoritiesNotice authorities={authorities} onDeep />
        </div>
      ) : (
        <p className="text-lg leading-relaxed text-text">{RECEIPT_PAPER}</p>
      )}
      <p className="text-[15px] leading-relaxed text-text-2">{RECEIPT_WHERE}</p>
      {note ? <p className="border-l-4 border-border pl-4 text-[15px] text-text">{note}</p> : null}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Btn tone="outline" size="md" onClick={copy}>
          <Copy className="h-5 w-5" aria-hidden /> {RECEIPT_COPY}
        </Btn>
        <Btn tone="outline" size="md" onClick={download}>
          <Download className="h-5 w-5" aria-hidden /> {RECEIPT_PDF}
        </Btn>
      </div>
      <p role="status" aria-live="polite" className="min-h-6 text-[15px] text-text">
        {said}
      </p>
      {uploads.length ? (
        <ul className="flex flex-col gap-2" aria-label="Fotos">
          {uploads.map((u, i) => (
            <li key={u.id} className="flex flex-wrap items-center gap-3 border border-border px-3 py-2 text-[15px]">
              <span className="min-w-0 flex-1">Foto {i + 1}</span>
              <span className="text-text-2">
                {u.status === 'done' ? 'Enviada' : u.status === 'failed' ? (u.error ?? 'No se pudo enviar') : 'Enviando…'}
              </span>
              {u.status === 'failed' && onRetry ? (
                <Btn tone="soft" size="sm" onClick={() => onRetry(u.id)}>
                  Reintentar
                </Btn>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      <Btn tone="action" size="lg" onClick={done} disabled={going}>
        <Check className="h-5 w-5" aria-hidden /> {RECEIPT_DONE}
      </Btn>
    </section>
  );
}
