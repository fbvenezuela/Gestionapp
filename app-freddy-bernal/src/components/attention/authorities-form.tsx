'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Plus, Save, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { CheckField, TextField } from '@/components/cms/fields';
import { saveAuthorities } from '@/lib/actions/attention-authorities';

// «Ajustes del sitio» → «Autoridades competentes» (decision 13 of 03/12/2026): nombre, teléfono, enlace, nota,
// verificado, activa. Only the verified and active ones show on the Buzón de corrupción (before «Empezar» and on its
// receipt). Saved by Administración or the web's approver; every change goes to the audit log.

type Row = { nombre: string; telefono: string; enlace: string; nota: string; verificado: boolean; activa: boolean };
type Obj = Record<string, unknown>;
const str = (v: unknown) => (typeof v === 'string' ? v : '');

export function AuthoritiesForm({ value }: { value: unknown }) {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>(
    Array.isArray(value)
      ? (value as Obj[]).map((a) => ({ nombre: str(a.nombre), telefono: str(a.telefono), enlace: str(a.enlace), nota: str(a.nota), verificado: a.verificado === true, activa: a.activa !== false }))
      : [],
  );
  const [busy, setBusy] = useState(false);
  const set = (i: number, r: Row) => setRows(rows.map((x, k) => (k === i ? r : x)));

  async function save() {
    setBusy(true);
    const list = rows.map((r) => ({
      nombre: r.nombre.trim(),
      ...(r.telefono.trim() ? { telefono: r.telefono.trim() } : {}),
      ...(r.enlace.trim() ? { enlace: r.enlace.trim() } : {}),
      ...(r.nota.trim() ? { nota: r.nota.trim() } : {}),
      verificado: r.verificado,
      activa: r.activa,
    }));
    const res = await saveAuthorities({ list });
    setBusy(false);
    if (res.ok) {
      toast.success('Guardado. El Buzón de corrupción ya lo muestra.');
      router.refresh();
    } else toast.error(res.error);
  }

  return (
    <Card data-authorities-form>
      <CardHeader
        title="Autoridades competentes"
        subtitle="Salen en el Buzón de corrupción, antes de «Empezar» y en el comprobante, solo las verificadas y activas. Sin ninguna, la web dice que se publican cuando estén verificadas. Solo un teléfono o un enlace https://."
      />
      <CardBody className="flex flex-col gap-4">
        {rows.length ? null : <p className="text-[15px] text-text-2">Sin autoridades todavía.</p>}
        {rows.map((r, i) => (
          <fieldset key={i} className="flex flex-col gap-3 border-t border-border pt-4">
            <legend className="sr-only">Autoridad {i + 1}</legend>
            <TextField label={`Nombre ${i + 1}`} value={r.nombre} onChange={(x) => set(i, { ...r, nombre: x })} max={120} placeholder="Nombre del organismo" />
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField label="Teléfono (opcional)" value={r.telefono} onChange={(x) => set(i, { ...r, telefono: x })} max={40} placeholder="Solo números" />
              <TextField label="Enlace (opcional)" value={r.enlace} onChange={(x) => set(i, { ...r, enlace: x })} max={500} placeholder="https://…" mono />
            </div>
            <TextField label="Nota (opcional)" value={r.nota} onChange={(x) => set(i, { ...r, nota: x })} max={300} placeholder="Cuándo acudir, horario" />
            <div className="flex flex-wrap gap-4">
              <CheckField label="Verificado" hint="Alguien del equipo confirmó el teléfono y el enlace." checked={r.verificado} onChange={(x) => set(i, { ...r, verificado: x })} />
              <CheckField label="Activa" hint="Sale en la web si también está verificada." checked={r.activa} onChange={(x) => set(i, { ...r, activa: x })} />
            </div>
            <Button type="button" variant="ghost" className="self-start" onClick={() => setRows(rows.filter((_, k) => k !== i))}>
              <X className="h-4 w-4" aria-hidden /> Quitar
            </Button>
          </fieldset>
        ))}
        <div className="flex flex-wrap gap-3">
          <Button type="button" variant="secondary" onClick={() => setRows([...rows, { nombre: '', telefono: '', enlace: '', nota: '', verificado: false, activa: true }])} disabled={rows.length >= 12}>
            <Plus className="h-4 w-4" aria-hidden /> Agregar una autoridad
          </Button>
          <Button type="button" onClick={save} disabled={busy}>
            <Save className="h-4 w-4" aria-hidden /> {busy ? 'Guardando…' : 'Guardar las autoridades'}
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}
