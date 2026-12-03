import { ATTENTION } from '@/lib/web/links';
import { ButtonLink, Container, Mark, textLinkClass, WebLink } from './ui';

// The public «no existe» (the (web) group's not-found and the app's global one, src/app/not-found.tsx): what happened and
// where to go, in plain words, in the website's own grammar (the new look, 03/12/2026: flat, no card of glass; the
// panel keeps its own «No encontramos esto»). The title says what happened, never an error code.
export function NotFoundMessage() {
  return (
    <Container className="py-16 sm:py-24">
      <div className="max-w-3xl border-t-2 border-w-ink pt-8">
        <Mark />
        <h1 className="mt-5 font-display text-w-h1 font-normal text-w-ink">Esta página no existe</h1>
        <p className="mt-4 w-measure text-w-lead text-w-ink-2">La dirección puede estar incompleta o la página ya no está disponible.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/">Ir al inicio</ButtonLink>
          <ButtonLink href="/actualidad" variant="outline">
            Ver noticias
          </ButtonLink>
        </div>
        <p className="mt-8 text-base leading-relaxed text-w-ink-2">
          Para conocer el estado de una solicitud, ingrese a{' '}
          <WebLink href={ATTENTION.lookup} className={textLinkClass}>
            Consultar mi solicitud
          </WebLink>
          .
        </p>
      </div>
    </Container>
  );
}
