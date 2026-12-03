// The public website's shape (the new look, 03/12/2026, «The look»): square and flat. Over every file of the website's
// pieces and pages (src/components/web and src/app/(web), but /atencion, whose screens are the mailboxes' package): no
// corner but the controls' 2 px (rounded-w-control), no shadow, no glass and no blur, nothing at 700 or more, and only
// the web's colours (w-*), never the panel's tokens. And the section's grammar: the ■ mark, the serif H2.
import fs from 'node:fs';
import path from 'node:path';
import { createElement as h } from 'react';
import { describe, expect, it } from 'vitest';
import { SectionHead, PageIntro, buttonClass } from '@/components/web/ui';
import { cardClass, boxClass } from '@/components/web/surfaces';
import { html } from './helpers/web-render';

const ROOTS = [path.join('src', 'components', 'web'), path.join('src', 'app', '(web)')];
const SKIP = [path.join('src', 'app', '(web)', 'atencion')];

function files(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    if (SKIP.some((s) => p.startsWith(s))) return [];
    return d.isDirectory() ? files(p) : /\.(tsx?|css)$/.test(d.name) ? [p] : [];
  });
}

const WEB_FILES = ROOTS.flatMap(files);
// Comments say what the rules are (they may name a forbidden class): only the code counts.
const code = (f: string) =>
  fs
    .readFileSync(f, 'utf8')
    .replace(/\{\s*\/\*[\s\S]*?\*\/\s*\}/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/^\s*\/\/.*$/gm, ' ')
    .replace(/\s\/\/\s.*$/gm, ' ');

/** Every line of the website's code that matches, as «file:line: text». */
function offenders(re: RegExp): string[] {
  return WEB_FILES.flatMap((f) =>
    code(f)
      .split('\n')
      .map((l, i) => ({ l, i }))
      .filter(({ l }) => re.test(l))
      .map(({ l, i }) => `${f}:${i + 1}: ${l.trim().slice(0, 140)}`),
  );
}

// A corner: any rounded-* (rounded, rounded-full, rounded-t-lg, rounded-[…], rounded-[var(--radius-card)]) but the
// controls' rounded-w-control and rounded-none.
const ROUNDED = /(?<![\w-])rounded(?:-(?:[trblxyse]{1,2}|ss|se|es|ee))?(?:-(?!w-control\b|none\b)[\w[\]().%/-]+)?(?![\w-])/;
const SHADOW = /(?<![\w-])(?:shadow|drop-shadow)(?:-(?!none\b)[\w[\]().%/,-]+)?(?![\w-])|--glass-shadow/;
const GLASS = /(?<![\w-])glass-[a-z]+|backdrop-blur|backdrop-filter|(?<![\w-])blur(?:-[\w[\]]+)?(?![\w-])/;
const HEAVY = /(?<![\w-])font-(?:bold|extrabold|black)(?![\w-])|font-weight:\s*(?:[7-9]00|bold)/;
// The panel's colour tokens (globals.css): the website draws only with its own (w-*).
const PANEL_COLOUR =
  /(?<![\w-])(?:bg|text|border|outline|decoration|fill|stroke|ring|divide|from|to|via|placeholder|caret|accent)-(?:bg|surface|surface-2|border|text|text-2|muted|accent|accent-hover|accent-soft|on-accent|accent-ink|action|action-hover|on-action|action-ink|ivory|charcoal|on-charcoal|slate|on-slate|olive|ok|ok-soft|warn|warn-soft|danger|danger-soft|info|info-soft|focus)(?![\w-])(?:\/\d+)?|var\(--c-/;

describe('la forma de la web: cuadrada y plana', () => {
  it('las reglas miran los archivos de la web (y no /atencion)', () => {
    expect(WEB_FILES.length).toBeGreaterThan(30);
    expect(WEB_FILES.some((f) => f.includes(`${path.sep}atencion${path.sep}`))).toBe(false);
    expect(WEB_FILES).toContain(path.join('src', 'components', 'web', 'site-header.tsx'));
    // The patterns catch what they must and leave what is allowed.
    for (const bad of ['rounded', 'rounded-full', 'rounded-2xl', 'rounded-t-lg', 'rounded-[var(--radius-card)]', 'rounded-[12px]'])
      expect(ROUNDED.test(`className="a ${bad} b"`), bad).toBe(true);
    for (const ok of ['rounded-w-control', 'rounded-none', 'sm:rounded-none']) expect(ROUNDED.test(`className="a ${ok} b"`), ok).toBe(false);
    for (const bad of ['shadow', 'shadow-lg', 'shadow-[var(--glass-shadow)]', 'drop-shadow-md']) expect(SHADOW.test(`"${bad}"`), bad).toBe(true);
    expect(SHADOW.test('"shadow-none"')).toBe(false);
    for (const bad of ['glass-card', 'backdrop-blur-md', 'blur-sm']) expect(GLASS.test(`"${bad}"`), bad).toBe(true);
    for (const bad of ['font-bold', 'sm:font-extrabold', 'font-black']) expect(HEAVY.test(`"${bad}"`), bad).toBe(true);
    expect(HEAVY.test('"font-semibold font-medium"')).toBe(false);
    for (const bad of ['bg-ivory', 'text-text', 'text-text-2', 'border-border', 'bg-accent-soft', 'text-on-charcoal/80', 'var(--c-focus)'])
      expect(PANEL_COLOUR.test(`"${bad}"`), bad).toBe(true);
    for (const ok of ['text-base', 'text-w-ink', 'bg-w-paper', 'border-w-rule', 'text-lg']) expect(PANEL_COLOUR.test(`"${ok}"`), ok).toBe(false);
  });

  it('ninguna esquina más que los 2 px de los controles', () => {
    expect(offenders(ROUNDED)).toEqual([]);
  });

  it('ninguna sombra, ningún vidrio y ningún desenfoque', () => {
    expect(offenders(SHADOW)).toEqual([]);
    expect(offenders(GLASS)).toEqual([]);
  });

  it('nada a 700 o más: Montserrat a 400, 500 o 600 y la serif a 400', () => {
    expect(offenders(HEAVY)).toEqual([]);
  });

  it('solo los colores de la web (w-*), nunca los del panel', () => {
    expect(offenders(PANEL_COLOUR)).toEqual([]);
  });

  it('las clases se combinan con el cn de la web, que conoce su escala de letra (el del panel tomaría text-w-h2 por un color)', () => {
    expect(WEB_FILES.filter((f) => /from '@\/lib\/cn'/.test(fs.readFileSync(f, 'utf8')))).toEqual([]);
  });

  it('las superficies y los botones salen planos y cuadrados', () => {
    expect(cardClass).not.toMatch(/rounded|shadow/);
    expect(boxClass).not.toMatch(/rounded|shadow/);
    for (const v of ['action', 'olive', 'outline', 'ghost', 'light'] as const) expect(buttonClass(v)).toContain('rounded-w-control');
  });
});

describe('la gramática de las secciones', () => {
  it('la marca ■, la ceja solo si se pide y el H2 en la serif', () => {
    const plain = html(h(SectionHead, { title: 'Últimas publicaciones' }));
    expect(plain).toMatch(/<span aria-hidden="true" class="inline-block h-3 w-3 shrink-0 bg-w-mark"><\/span>/);
    expect(plain).toMatch(/<h2 class="[^"]*font-display[^"]*text-w-h2[^"]*">Últimas publicaciones<\/h2>/);
    expect(plain).not.toContain('uppercase');
    const withEyebrow = html(h(SectionHead, { title: 'Lo reportado y lo arreglado', eyebrow: 'Reporte de vías', more: { href: '/x', label: 'Ver todo' } }));
    expect(withEyebrow).toMatch(/uppercase[^"]*">Reporte de vías<\/p>/);
    expect(withEyebrow).toContain('href="/x"');
    // On a deep band the title is light.
    expect(html(h(SectionHead, { title: 'T', tone: 'deep' }))).toMatch(/<h2 class="[^"]*text-w-on-deep/);
  });

  it('la apertura de una página: el texto sobre el oliva profundo; la foto en su propio marco, al lado', () => {
    const out = html(h(PageIntro, { title: 'Noticias', intro: 'Lo último.' }));
    expect(out).toMatch(/^<section class="w-on-deep bg-w-deep text-w-on-deep">/);
    expect(out).toMatch(/<h1 class="[^"]*font-display[^"]*text-w-h1/);
    const withPhoto = html(h(PageIntro, { title: 'El gobernador', photo: h('img', { alt: 'Retrato (prueba)', src: '/x.png' }) }));
    expect(withPhoto).toMatch(/<div class="lg:col-span-5"><img/);
  });
});
