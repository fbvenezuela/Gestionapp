'use client';

import type { ReactNode } from 'react';
import { AUTHORITIES_LEAD, AUTHORITIES_PENDING } from '@/lib/participation/mailbox-texts';
import type { PublicAuthority } from '@/lib/web/site-settings';
import type { Territory } from '@/lib/web/public';
import { cn } from '@/lib/cn';
import { FieldBox, FieldError, describedBy, inputStyle } from './kit';

// The small pieces the three mailboxes share (src/components/participation/mailbox-forms.tsx): the authorities notice
// (decision 13), full-width radio rows, the place fields. Square and flat, on the web's tokens.

/** «Si hay riesgo para su vida…» and the verified, active authorities; or the sentence that they come when verified. */
export function AuthoritiesNotice({ authorities, onDeep = false }: { authorities: PublicAuthority[]; onDeep?: boolean }) {
  const link = onDeep ? 'text-on-charcoal underline underline-offset-2' : 'text-accent-ink underline underline-offset-2';
  return (
    <div className="flex flex-col gap-2 text-[15px] leading-relaxed" data-authorities>
      <p className="font-semibold">{AUTHORITIES_LEAD}</p>
      {authorities.length ? (
        <ul className="flex flex-col gap-2">
          {authorities.map((a) => (
            <li key={a.nombre}>
              <span className="font-semibold">{a.nombre}</span>
              {a.telefono && a.telHref ? (
                <>
                  {' · '}
                  <a href={a.telHref} className={link}>
                    {a.telefono}
                  </a>
                </>
              ) : null}
              {a.enlace ? (
                <>
                  {' · '}
                  <a href={a.enlace} className={link} rel="noopener noreferrer">
                    Sitio web
                  </a>
                </>
              ) : null}
              {a.nota ? <span className="block opacity-90">{a.nota}</span> : null}
            </li>
          ))}
        </ul>
      ) : (
        <p>{AUTHORITIES_PENDING}</p>
      )}
    </div>
  );
}

/** Full-width radio rows (the categories, «¿Para quién es?»): each row a 48 px target, the whole row taps. */
export function ChoiceRows<T extends string>({
  id, legend, name, options, value, onChange, error, hint,
}: {
  id: string;
  legend: ReactNode;
  name: string;
  options: readonly { value: T; label: string }[];
  value: T | '';
  onChange: (v: T) => void;
  error?: string;
  hint?: ReactNode;
}) {
  return (
    <fieldset id={id} tabIndex={-1} className="flex flex-col gap-2 outline-none" aria-describedby={describedBy(id, { hint, error })}>
      <legend className="mb-2 text-lg font-semibold text-text">{legend}</legend>
      {hint ? (
        <p id={`${id}-hint`} className="-mt-1 mb-1 text-[15px] text-text-2">
          {hint}
        </p>
      ) : null}
      <div className="flex flex-col border-t border-border">
        {options.map((o) => (
          <label
            key={o.value}
            className={cn(
              'flex min-h-12 cursor-pointer items-center gap-3 border-b border-border px-1 py-3 text-base text-text hover:bg-surface-2',
              value === o.value && 'bg-surface-2',
            )}
          >
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="size-5 shrink-0 accent-accent" />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
      {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
    </fieldset>
  );
}

/** «Municipio» (required) and «Parroquia» when the official list has them, then the sector (free text, optional). */
export function PlaceFields({
  municipalities, municipalityId, parishId, sector, onChange, errors, sectorLabel = 'Parroquia, sector o localidad', autoOff = false,
}: {
  municipalities: Territory[];
  municipalityId: string;
  parishId: string;
  sector: string;
  onChange: (p: { municipalityId?: string; parishId?: string; sector?: string }) => void;
  errors: Record<string, string>;
  sectorLabel?: string;
  autoOff?: boolean;
}) {
  const parishes = municipalities.find((m) => m.id === municipalityId)?.parishes ?? [];
  return (
    <div className="flex flex-col gap-5">
      <FieldBox id="f-municipalityId" label="Municipio" error={errors.municipalityId}>
        <select
          id="f-municipalityId"
          className={inputStyle}
          value={municipalityId}
          onChange={(e) => onChange({ municipalityId: e.currentTarget.value, parishId: '' })}
          aria-invalid={errors.municipalityId ? true : undefined}
          aria-describedby={describedBy('f-municipalityId', { error: errors.municipalityId })}
          autoComplete="off"
        >
          <option value="">Elija el municipio</option>
          {municipalities.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </FieldBox>
      {parishes.length ? (
        <FieldBox id="f-parishId" label="Parroquia" optional>
          <select id="f-parishId" className={inputStyle} value={parishId} onChange={(e) => onChange({ parishId: e.currentTarget.value })} autoComplete="off">
            <option value="">Elija la parroquia</option>
            {parishes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </FieldBox>
      ) : null}
      <FieldBox id="f-sector" label={sectorLabel} optional error={errors.sector}>
        <input
          id="f-sector"
          className={inputStyle}
          value={sector}
          maxLength={200}
          autoComplete={autoOff ? 'off' : 'address-level3'}
          onChange={(e) => onChange({ sector: e.currentTarget.value })}
        />
      </FieldBox>
    </div>
  );
}
