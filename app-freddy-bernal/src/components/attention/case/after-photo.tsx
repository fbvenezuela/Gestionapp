'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Camera } from 'lucide-react';
import { Button } from '@/components/ui/button';

// «Foto del después» (decision 14 of 03/12/2026): one photo of the fixed road, with the required check. The server
// re-encodes it; the case then counts as «Arreglado» on the public map (the photo is never public).
export const AFTER_CHECK = 'Revisé que no se ven caras, placas de vehículos ni números de casa';

export function AfterPhotoForm({ requestId, hasPhoto }: { requestId: string; hasPhoto: boolean }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function send() {
    if (!file) return setMsg({ ok: false, text: 'Elija la foto.' });
    if (!checked) return setMsg({ ok: false, text: `Marque «${AFTER_CHECK}».` });
    setBusy(true);
    const fd = new FormData();
    fd.set('file', file, 'despues.jpg');
    fd.set('revisada', '1');
    try {
      const res = await fetch(`/admin/atencion/${requestId}/despues`, { method: 'POST', body: fd });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.ok && body.ok) {
        setMsg({ ok: true, text: 'Foto guardada. En el mapa público el caso cuenta como «Arreglado».' });
        setFile(null);
        setChecked(false);
        router.refresh();
      } else setMsg({ ok: false, text: body.error ?? 'No se pudo guardar la foto.' });
    } catch {
      setMsg({ ok: false, text: 'No se pudo guardar la foto. Revise la señal.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 text-[15px]" data-after-photo>
      {hasPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/admin/atencion/${requestId}/despues`} alt="Foto del después de este reporte" className="max-h-72 w-full border border-border object-contain" />
      ) : null}
      <label className="flex flex-col gap-1 font-semibold">
        {hasPhoto ? 'Cambiar la foto del después' : 'Foto del después'}
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.currentTarget.files?.[0] ?? null)} className="min-h-11 font-normal" />
      </label>
      <label className="flex min-h-11 cursor-pointer items-start gap-3">
        <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.currentTarget.checked)} className="mt-0.5 size-5 shrink-0 accent-accent" />
        <span>{AFTER_CHECK}</span>
      </label>
      <Button type="button" onClick={send} disabled={busy} className="w-fit">
        <Camera className="h-4 w-4" aria-hidden /> {busy ? 'Guardando…' : 'Guardar la foto del después'}
      </Button>
      <p role="status" aria-live="polite" className={msg?.ok ? 'text-ok' : 'text-danger'}>
        {msg?.text ?? ''}
      </p>
    </div>
  );
}
