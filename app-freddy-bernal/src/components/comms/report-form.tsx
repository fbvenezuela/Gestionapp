'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, ImagePlus, X } from 'lucide-react';
import { createCommsReport } from '@/lib/actions/comms';
import { compressImage } from '@/lib/media/probe';
import { ACTIVITY_LABEL, ACTIVITY_TYPES } from '@/lib/domain/comms';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/field';

// «Nuevo reporte» (04/12/2026): the unit is fixed by the account; the photos are compressed on the phone (without
// their metadata) and go up one by one after the report is saved. If sending fails, the text stays in this phone
// (localStorage) and «Reintentar» sends it again; photos already sent are not sent twice.

const DRAFT_KEY = 'comms-report-draft-v1';
type Values = {
  activityName: string;
  activityType: string;
  activityDate: string;
  place: string;
  beneficiaries: string;
  beneficiariesCount: string;
  deliveries: string;
  notes: string;
  municipality?: string;
};
type Photo = { key: string; file: File; url: string; state: 'waiting' | 'sending' | 'sent' | 'failed' };

function readDraft(): Values | null {
  try {
    const v = localStorage.getItem(DRAFT_KEY);
    return v ? (JSON.parse(v) as Values) : null;
  } catch {
    return null;
  }
}
function writeDraft(v: Values | null) {
  try {
    if (v) localStorage.setItem(DRAFT_KEY, JSON.stringify(v));
    else localStorage.removeItem(DRAFT_KEY);
  } catch {
    /* private window: nothing to keep */
  }
}

export function CommsReportForm({ kind, today, unitValue, unitOptions }: { kind: 'alcaldia' | 'institucion'; today: string; unitValue: string; unitOptions: string[] }) {
  const router = useRouter();
  const empty: Values = { municipality: kind === 'alcaldia' ? unitValue : undefined, activityName: '', activityType: 'entrega', activityDate: today, place: '', beneficiaries: '', beneficiariesCount: '', deliveries: '', notes: '' };
  const [v, setV] = useState<Values>(empty);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [reportId, setReportId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasDraft, setHasDraft] = useState(false);
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // After the first paint (the server cannot read this phone's storage).
    const t = setTimeout(() => {
      const d = readDraft();
      if (d) {
        setV(d);
        setHasDraft(true);
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const set = (k: keyof Values) => (e: { target: { value: string } }) => setV((o) => ({ ...o, [k]: e.target.value }));

  async function addFiles(list: FileList | null) {
    if (!list) return;
    setError(null);
    for (const f of Array.from(list)) {
      try {
        const small = await compressImage(f, 1600, 0.8);
        setPhotos((p) => [...p, { key: `${Date.now()}-${Math.random()}`, file: small, url: URL.createObjectURL(small), state: 'waiting' }]);
      } catch (e) {
        setError((e as Error).message || 'No se pudo preparar la foto.');
      }
    }
  }

  async function send() {
    setBusy(true);
    setError(null);
    writeDraft(v);
    let id = reportId;
    try {
      if (!id) {
        const r = await createCommsReport(v);
        if (!r.ok) {
          setError(r.error);
          setHasDraft(true);
          return;
        }
        id = r.data!.id;
        setReportId(id);
      }
      let failed = 0;
      for (const [i, p] of photos.entries()) {
        if (p.state === 'sent') continue;
        setPhotos((all) => all.map((x) => (x.key === p.key ? { ...x, state: 'sending' } : x)));
        const fd = new FormData();
        fd.set('reportId', id);
        fd.set('position', String(i));
        fd.set('file', p.file, p.file.name);
        const res = await fetch('/api/reporte/foto', { method: 'POST', body: fd }).catch(() => null);
        const ok = !!res?.ok;
        if (!ok) failed++;
        setPhotos((all) => all.map((x) => (x.key === p.key ? { ...x, state: ok ? 'sent' : 'failed' } : x)));
      }
      if (failed) {
        setError(`El reporte se guardó, pero ${failed === 1 ? 'una foto no subió' : `${failed} fotos no subieron`}. Toca «Reintentar».`);
        setHasDraft(true);
        return;
      }
      writeDraft(null);
      router.push(`/reporte/${id}?enviado=1`);
    } catch {
      setError('No hay señal o la app no respondió. Tu reporte quedó guardado en este teléfono: toca «Reintentar».');
      setHasDraft(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        void send();
      }}
    >
      {hasDraft && !busy && (
        <p className="rounded-[var(--radius-control)] border border-border bg-surface-2 p-3 text-sm">Tienes un reporte sin enviar en este teléfono.</p>
      )}
      {/* The alcaldía director reports for any of the 29 (04/12/2026: one person covers them all); an institution's is fixed. */}
      <Field label={kind === 'alcaldia' ? 'Alcaldía' : 'Institución'} htmlFor="unit" hint={kind === 'alcaldia' ? 'Elige la alcaldía de la actividad: están los 29 municipios del Táchira.' : undefined}>
        <Select id="unit" value={kind === 'alcaldia' ? (v.municipality ?? unitValue) : unitValue} disabled={kind !== 'alcaldia'} onChange={set('municipality')} className="font-semibold">
          {(unitOptions.includes(unitValue) ? unitOptions : [unitValue, ...unitOptions]).map((u) => (
            <option key={u} value={u}>
              {kind === 'alcaldia' ? `Alcaldía de ${u}` : u}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Nombre de la actividad" htmlFor="activityName">
        <Input id="activityName" required minLength={3} maxLength={200} value={v.activityName} onChange={set('activityName')} placeholder="Ej.: Entrega de 20 bombonas" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Tipo" htmlFor="activityType">
          <Select id="activityType" value={v.activityType} onChange={set('activityType')}>
            {ACTIVITY_TYPES.map((t) => (
              <option key={t} value={t}>
                {ACTIVITY_LABEL[t]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Fecha" htmlFor="activityDate">
          <Input id="activityDate" type="date" required value={v.activityDate} onChange={set('activityDate')} />
        </Field>
      </div>
      <Field label={kind === 'alcaldia' ? 'Comunidad' : 'Lugar'} htmlFor="place">
        <Input id="place" maxLength={200} value={v.place} onChange={set('place')} />
      </Field>
      <div className="grid grid-cols-[1fr_7rem] gap-3">
        <Field label="Beneficiarios" htmlFor="beneficiaries">
          <Input id="beneficiaries" maxLength={500} value={v.beneficiaries} onChange={set('beneficiaries')} placeholder="Ej.: familias del sector" />
        </Field>
        <Field label="¿Cuántos?" htmlFor="beneficiariesCount">
          <Input id="beneficiariesCount" type="number" inputMode="numeric" min={0} value={v.beneficiariesCount} onChange={set('beneficiariesCount')} />
        </Field>
      </div>
      <Field label={kind === 'alcaldia' ? 'Entregas, obras o servicios realizados' : 'Entregas o servicios realizados'} htmlFor="deliveries">
        <Textarea id="deliveries" rows={3} maxLength={2000} value={v.deliveries} onChange={set('deliveries')} />
      </Field>
      <Field label="Observaciones" htmlFor="notes">
        <Textarea id="notes" rows={2} maxLength={2000} value={v.notes} onChange={set('notes')} />
      </Field>

      <div className="space-y-2">
        <p className="text-sm font-semibold">Fotos</p>
        <div className="flex gap-2">
          <Button type="button" variant="secondary" onClick={() => camera.current?.click()}>
            <Camera className="size-4" aria-hidden /> Cámara
          </Button>
          <Button type="button" variant="secondary" onClick={() => gallery.current?.click()}>
            <ImagePlus className="size-4" aria-hidden /> Galería
          </Button>
        </div>
        <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => void addFiles(e.target.files)} />
        <input ref={gallery} type="file" accept="image/*" multiple className="hidden" onChange={(e) => void addFiles(e.target.files)} />
        {photos.length > 0 && (
          <ul className="grid grid-cols-3 gap-2">
            {photos.map((p) => (
              <li key={p.key} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt="Foto del reporte" className="aspect-square w-full rounded-[var(--radius-control)] object-cover" />
                <span className="absolute bottom-1 left-1 rounded bg-surface px-1 text-xs">
                  {p.state === 'sent' ? 'Subida' : p.state === 'sending' ? 'Subiendo…' : p.state === 'failed' ? 'No subió' : ''}
                </span>
                {p.state !== 'sent' && !busy && (
                  <button type="button" aria-label="Quitar foto" className="absolute right-1 top-1 rounded-full bg-surface p-1" onClick={() => setPhotos((all) => all.filter((x) => x.key !== p.key))}>
                    <X className="size-4" aria-hidden />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" disabled={busy}>
        {busy ? 'Enviando…' : error || (hasDraft && reportId) ? 'Reintentar' : 'Enviar reporte'}
      </Button>
    </form>
  );
}
