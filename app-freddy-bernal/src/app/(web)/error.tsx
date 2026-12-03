'use client';

import Link from 'next/link';

// A page of the website that could not load (the database or the network failed): what happened in plain words and
// two ways out, in the website's flat grammar. No technical detail reaches the page. Plain strings (a client component:
// no class helper).
export default function WebError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="w-wrap py-16 sm:py-24">
      <div className="max-w-3xl border-t-2 border-w-ink pt-8">
        <span aria-hidden className="inline-block h-3 w-3 bg-w-mark" />
        <h1 className="mt-5 font-display text-w-h1 font-normal text-w-ink">No se pudo cargar la página</h1>
        <p className="mt-4 max-w-[68ch] text-w-lead text-w-ink-2">La página no está disponible en este momento. Intente de nuevo en unos minutos.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => retry()}
            className="inline-flex min-h-12 items-center rounded-w-control bg-w-deep px-5 font-semibold text-w-on-deep hover:bg-w-deep-hover"
          >
            Intentar de nuevo
          </button>
          <Link href="/" prefetch={false} className="inline-flex min-h-12 items-center rounded-w-control border border-w-ink px-5 font-semibold text-w-ink hover:bg-w-band">
            Ir al inicio
          </Link>
        </div>
      </div>
    </div>
  );
}
