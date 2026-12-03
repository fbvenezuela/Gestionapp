// The public website's surfaces (the new look, 03/12/2026: square and flat), in one place. The website's own base, like
// src/components/ui is the panel's: pages and blocks take these classes and never draw a card by hand
// (tests/unit/ui-glass-screens.test.ts). No corner, no shadow, no glass: a hairline and the surface colour are all a card
// has; the panel's glass stays in the panel (tests/unit/web-shape.test.ts). No imports, so a client component (the error
// page) can use them without pulling anything else along.

/** A card that stands on the page: the surface colour and a hairline. */
export const cardClass = 'border border-w-rule bg-w-surface';

/** The same surface for a box that belongs to the page (a list, a filter form, a data sheet). */
export const boxClass = 'border border-w-rule bg-w-surface';

/** A quiet box on the light band colour, without a line (a note, the «Acotaciones» box of an article). */
export const bandBoxClass = 'bg-w-band';
