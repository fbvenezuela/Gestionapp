'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { KeyRound } from 'lucide-react';
import { openCase } from '@/lib/actions/participation';
import { CONSULT_CODE_LABEL, CONSULT_PHRASE_HINT, CONSULT_PHRASE_LABEL } from '@/lib/participation/mailbox-texts';
import { Btn, FieldBox, describedBy, inputStyle } from './kit';
import { Turnstile } from './turnstile';

/**
 * «Consultar mi solicitud» (design §4; decision 4 of 03/12/2026): the code and the frase clave (or the old key of an
 * «AC-2026-…» code) go by POST (a server action; never in the address, no GET parameters), and a wrong one in any part
 * gets the one answer «No hay ninguna solicitud con esos datos». After five misses on one code, Turnstile again (when it
 * is configured). Works without JavaScript too.
 */
export function LookupForm({ notice, turnstileSiteKey = null }: { notice?: string | null; turnstileSiteKey?: string | null }) {
  const [state, action, pending] = useActionState(openCase, null);
  const [token, setToken] = useState<string | null>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const error = state?.status === 'error' ? state.error : null;
  const fe = state?.status === 'error' ? (state.fieldErrors ?? {}) : {};
  const askTurnstile = !!turnstileSiteKey && state?.status === 'error' && !!state.turnstile;

  useEffect(() => {
    if (state) alertRef.current?.focus();
  }, [state]);

  return (
    <form action={action} className="flex flex-col gap-6" noValidate autoComplete="off">
      {error || notice ? (
        <div ref={alertRef} tabIndex={-1} role="alert" className="border-2 border-danger bg-danger-soft p-4 text-text outline-none">
          <p className="text-lg font-semibold text-danger">{error ?? notice}</p>
          {error && !Object.keys(fe).length ? (
            <p className="mt-1 text-[15px]">Verifique que el código y la frase estén completos, tal como los anotó.</p>
          ) : null}
        </div>
      ) : null}
      <FieldBox id="f-reference" label={CONSULT_CODE_LABEL} hint="Comienza con AC-. Ejemplo: AC-7K2M-9QXP-4BNE-W8RT." error={fe.reference}>
        <input
          id="f-reference"
          name="reference"
          className={`${inputStyle} font-mono text-lg uppercase tracking-wider`}
          defaultValue={state?.status === 'error' ? state.reference : ''}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={40}
          required
          aria-invalid={fe.reference ? true : undefined}
          aria-describedby={describedBy('f-reference', { hint: true, error: fe.reference })}
        />
      </FieldBox>
      <FieldBox id="f-secret" label={CONSULT_PHRASE_LABEL} hint={CONSULT_PHRASE_HINT} error={fe.secret}>
        <input
          id="f-secret"
          name="secret"
          type="text"
          className={`${inputStyle} text-lg`}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={200}
          required
          aria-invalid={fe.secret ? true : undefined}
          aria-describedby={describedBy('f-secret', { hint: true, error: fe.secret })}
        />
      </FieldBox>
      {askTurnstile ? (
        <>
          <Turnstile siteKey={turnstileSiteKey!} onToken={setToken} />
          <input type="hidden" name="cf-turnstile-response" value={token ?? ''} />
        </>
      ) : null}
      <Btn type="submit" tone="action" size="lg" disabled={pending}>
        <KeyRound className="h-5 w-5" aria-hidden />
        {pending ? 'Buscando…' : 'Consultar'}
      </Btn>
    </form>
  );
}
