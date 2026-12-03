// next/font/google outside Next (Vitest): the font loaders are a build-time transform, so a test that renders a
// component that names a font (the website's frame, src/components/web/fonts.ts) gets this stand-in: the same shape,
// with the CSS variable's name as its class, and no download.
type FontOptions = { variable?: string };
type FontResult = { className: string; variable: string; style: { fontFamily: string } };

function loader(name: string) {
  return (o: FontOptions = {}): FontResult => ({
    className: `font-${name.toLowerCase()}`,
    variable: o.variable ? `font-var-${o.variable.replace(/^--/, '')}` : '',
    style: { fontFamily: name },
  });
}

export const Literata = loader('Literata');
export const Montserrat = loader('Montserrat');
