// The new home's pieces (the build spec of 03/12/2026, «Home» and decision 15): the first band (the name, the title, the
// three doors in their order, the rows under them, «Otros trámites», the emergency notice), «Lo reportado y lo
// arreglado» with and without figures (home-road.ts: null today), the public counts («menos de 3»), the three state chips
// (never colour alone), a door's one-shot choice (set only on a plain tap, before the soft navigation) and the logo slot
// (today's text wordmark while brand.identity is null; a <picture> with the white version on dark when the files exist).
import { createElement as h, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HomeFirstBand, HomeRoadView, homeBlocks } from '@/components/web/home';
import { DoorLink } from '@/components/web/door-link';
import { DoorExtras, Doors } from '@/components/web/doors';
import { StateChip, StateLegend } from '@/components/web/state-chip';
import { BrandLogo } from '@/components/brand/brand-logo';
import { BrandMark } from '@/components/brand/brand-mark';
import { clearMailboxIntent, peekMailboxIntent } from '@/components/participation/mailbox-intent';
import { logoPicture, markPicture } from '@/lib/brand';
import { EMERGENCY_NOTICE } from '@/lib/participation/notices';
import type { Block } from '@/lib/web/blocks';
import { homeRoadFigures, publicCount, roadCounts, roadNumbersShown, roadSentence, ROAD_MAP_PATH, ROAD_NUMBERS_FROM, type HomeRoadFigures } from '@/lib/web/home-road';
import { brandIdentityOf } from '@/lib/web/site-settings';
import { html, site } from './helpers/web-render';

const positions = (out: string, words: string[]) => words.map((w) => out.indexOf(w));
const inOrder = (xs: number[]) => xs.every((x) => x > -1) && xs.every((x, i) => i === 0 || x > xs[i - 1]);

describe('la primera franja de la portada', () => {
  const out = html(h(HomeFirstBand, { site, photo: null }));

  it('el nombre es el h1 y el cargo va debajo, en el oliva profundo', () => {
    expect(out).toMatch(/^(<link rel="preload"[^>]*>)*<section aria-labelledby="portada-titulo" class="w-on-deep relative isolate overflow-hidden bg-w-deep text-w-on-deep">/);
    expect(out).toMatch(new RegExp(`<h1 id="portada-titulo" class="[^"]*font-display text-w-hero[^"]*">${site.name}</h1><p class="[^"]*">${site.title}</p>`));
    // Without the page's photo, a credited photo of the Táchira takes the right column (04/12/2026).
    expect(out).toContain('Catedral de San Cristóbal');
  });

  it('las tres puertas en su orden, con su pista, a la dirección neutra; luego las filas, «Otros trámites» y el aviso', () => {
    expect(inOrder(positions(out, ['Buzón de ayudas', 'Medicinas, prótesis, vivienda y más', 'Reporte de vías', 'Huecos, derrumbes, alumbrado', 'Buzón de corrupción', 'Anónimo: sin cuenta ni teléfono']))).toBe(true);
    expect(out.match(/href="\/atencion\/buzones"/g)).toHaveLength(3);
    expect(inOrder(positions(out, ['Buzón de corrupción', 'Consultar mi solicitud', 'Reportar otro problema', 'Dejar una acotación', 'Otros trámites', 'Enviar una sugerencia', 'Enviar un reconocimiento', EMERGENCY_NOTICE]))).toBe(true);
    expect(out).toMatch(/<details[^>]*><summary[^>]*>.*Otros trámites<\/summary>/);
    // 72 px rows on a phone; three panels from 1024 px.
    expect(out).toContain('min-h-[84px]');
    expect(out).toContain('lg:grid-cols-3');
    // Nothing of the first screen moves (no block to reveal).
    expect(out).not.toContain('data-w-block');
  });

  it('con la foto del modo real: a la derecha desde 1024 px (columnas 9 a 12), en su propio marco', () => {
    const photo = { key: 'web/foto-prueba.jpg', kind: 'image', mime: 'image/jpeg', bytes: 1000, alt: 'Retrato (prueba)', focalX: 0.5, focalY: 0.3 } as never;
    const withPhoto = html(h(HomeFirstBand, { site, photo }));
    expect(withPhoto).toContain('lg:grid-cols-12');
    expect(withPhoto).toMatch(/<div class="lg:col-span-8">[\s\S]*<div class="hidden lg:col-span-4 lg:block"><div class="relative overflow-hidden bg-w-band aspect-\[3\/4\] w-full"><img alt="Retrato \(prueba\)"/);
  });

  it('debajo de las dos franjas, los bloques de la página sin la portada ni los accesos (la primera franja los dibuja)', () => {
    const blocks = ['hero', 'participation', 'news', 'channels'].map((type, i) => ({ id: `b${i}`, type, visible: true, data: {} }) as unknown as Block);
    expect(homeBlocks(blocks).map((b) => b.type)).toEqual(['news', 'channels']);
  });
});

describe('«Lo reportado y lo arreglado»', () => {
  const figures = (total: number, byState: HomeRoadFigures['byState']): HomeRoadFigures => ({ total, byState, from: '2025-12-03', to: '2026-12-03' });

  it('sin cifras: solo «Ver el mapa de vías» y «Reportar una vía»', async () => {
    // The real figures come from the public road map (package B): the demo's invented vías reports, or null.
    const real = await homeRoadFigures();
    expect(real === null || (real.total > 0 && real.total === real.byState.recibido + real.byState.en_camino + real.byState.arreglado)).toBe(true);
    const out = html(h(HomeRoadView, { figures: null, demo: true }));
    expect(out).toMatch(/uppercase[^"]*">Reporte de vías<\/p>/);
    expect(out).toMatch(/<h2 id="lo-reportado"[^>]*>Lo reportado y lo arreglado<\/h2>/);
    expect(out).toContain(`href="${ROAD_MAP_PATH}"`);
    expect(out).toMatch(/href="\/atencion\/buzones">Reportar una vía<\/a>/);
    expect(out).not.toContain('últimos 12 meses');
    expect(out).not.toContain('text-w-num');
  });

  it('con cifras: la frase con los totales, tres numerales grandes con sus chips, en el orden de la leyenda', () => {
    const f = figures(120, { recibido: 50, en_camino: 30, arreglado: 40 });
    const out = html(h(HomeRoadView, { figures: f, demo: false }));
    expect(out).toContain('En los últimos 12 meses se reportaron 120 problemas en las vías del estado; 40 ya están arreglados.');
    expect(out.match(/font-display text-w-num/g)).toHaveLength(3);
    expect(inOrder(positions(out, ['>50<', 'Recibido', '>30<', 'En camino', '>40<', 'Arreglado']))).toBe(true);
  });

  it('en el modo real, los números solo desde 30 reportes; la demo, siempre; y los conteos públicos menores de 3 dicen «menos de 3»', () => {
    expect(ROAD_NUMBERS_FROM).toBe(30);
    const few = figures(29, { recibido: 27, en_camino: 2, arreglado: 0 });
    expect(roadNumbersShown(few, false)).toBe(false);
    expect(roadNumbersShown(few, true)).toBe(true);
    expect(roadNumbersShown(figures(30, { recibido: 30, en_camino: 0, arreglado: 0 }), false)).toBe(true);
    expect(roadNumbersShown(null, true)).toBe(false);
    expect(roadNumbersShown(figures(0, { recibido: 0, en_camino: 0, arreglado: 0 }), true)).toBe(false);
    expect([0, 1, 2, 3, 1250].map(publicCount)).toEqual(['0', 'menos de 3', 'menos de 3', '3', '1.250']);
    expect(roadCounts(few).map((c) => c.count)).toEqual(['27', 'menos de 3', '0']);
    expect(roadSentence(figures(40, { recibido: 20, en_camino: 18, arreglado: 2 }))).toContain('; menos de 3 ya están arreglados.');
    expect(html(h(HomeRoadView, { figures: few, demo: false }))).not.toContain('text-w-num');
  });
});

describe('los chips de los estados públicos: nunca solo por el color', () => {
  it('Recibido hueco «•», En camino ocre rayado «→», Arreglado oliva sólido «✓», con su nombre', () => {
    const rec = html(h(StateChip, { state: 'recibido' }));
    const way = html(h(StateChip, { state: 'en_camino', count: '12' }));
    const fix = html(h(StateChip, { state: 'arreglado' }));
    expect(rec).toMatch(/data-shape="hollow"[^>]*bg-w-st-rec-fill[^>]*><span>•<\/span>/);
    expect(way).toMatch(/data-shape="hatched"[^>]*bg-w-st-way-fill[^>]*repeating-linear-gradient/);
    expect(way).toContain('→');
    expect(way).toContain('En camino<span class="font-medium"> · 12</span>');
    expect(fix).toMatch(/data-shape="solid"[^>]*bg-w-st-fix-fill[^>]*><span>✓<\/span>/);
    // The swatch is decoration: the name says the state.
    for (const out of [rec, way, fix]) expect(out).toMatch(/^<span class="[^"]*"><span aria-hidden="true"/);
    expect(inOrder(positions(html(h(StateLegend, {})), ['Recibido', 'En camino', 'Arreglado']))).toBe(true);
  });
});

describe('una puerta: la elección solo en la memoria de la página', () => {
  afterEach(() => {
    clearMailboxIntent();
    vi.unstubAllGlobals();
  });
  const tap = (door: 'ayudas' | 'vias' | 'corrupcion', e: Partial<{ button: number; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; altKey: boolean; defaultPrevented: boolean }> = {}) => {
    const el = DoorLink({ door, children: 'x' }) as ReactElement<{ href: string; onClick: (ev: unknown) => void }>;
    el.props.onClick({ button: 0, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, defaultPrevented: false, ...e });
    return el.props.href;
  };

  it('un toque simple la deja antes de la navegación suave; la dirección es siempre la neutra', () => {
    vi.stubGlobal('window', {});
    expect(tap('corrupcion')).toBe('/atencion/buzones');
    expect(peekMailboxIntent()).toBe('corrupcion');
    expect(tap('vias')).toBe('/atencion/buzones');
    expect(peekMailboxIntent()).toBe('vias');
  });

  it('un toque que abre otra pestaña o ventana (tecla, botón del medio) no la deja: esa pestaña llega al selector', () => {
    vi.stubGlobal('window', {});
    for (const e of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }, { defaultPrevented: true }]) {
      tap('ayudas', e);
      expect(peekMailboxIntent(), JSON.stringify(e)).toBeNull();
    }
  });

  it('las puertas y lo de debajo, también en claro (el menú, el bloque de atención)', () => {
    const doors = html(h(Doors, { tone: 'paper' }));
    expect(doors).toMatch(/^<ul aria-label="Buzones" class="border-y border-w-rule">/);
    expect(inOrder(positions(doors, ['Buzón de ayudas', 'Reporte de vías', 'Buzón de corrupción']))).toBe(true);
    expect(html(h(DoorExtras, { tone: 'paper' }))).toContain(EMERGENCY_NOTICE);
  });
});

describe('el espacio del logo (decisión 15)', () => {
  const file = (name: string, w = 160, hgt = 40) => ({ src: `/marca/${name}.png`, src2x: `/marca/${name}@2x.png`, width: w, height: hgt });

  it('sin brand.identity (hoy): el nombre en letras y el cuadrito «FB», sin <img>', () => {
    expect(site.identity).toBeNull();
    expect(logoPicture(null, 'auto')).toBeNull();
    const out = html(h(BrandLogo, { identity: null, name: site.name, title: site.title }));
    expect(out).toContain(`>${site.name}</span>`);
    expect(out).toContain(site.title);
    expect(out).not.toMatch(/<img|<picture/);
    // The panel's tile, the same markup its layouts draw today.
    expect(html(h(BrandMark, { identity: null, letters: 'FB', label: site.name }))).toBe(
      '<span class="grid h-9 w-9 place-items-center rounded-[var(--radius-control)] bg-accent font-bold text-on-accent">FB</span>',
    );
  });

  it('con los archivos: un <picture> que cambia a la versión blanca en un teléfono oscuro, y solo la blanca sobre el pie', () => {
    const id = brandIdentityOf({ identity: { logo: { primary: file('logo-primario'), white: file('logo-blanco') }, mark: { primary: file('marca-primaria', 40, 40) } } })!;
    expect(logoPicture(id, 'auto')).toEqual({
      src: '/marca/logo-primario.png',
      srcSet: '/marca/logo-primario.png 1x, /marca/logo-primario@2x.png 2x',
      width: 160,
      height: 40,
      darkSrcSet: '/marca/logo-blanco.png 1x, /marca/logo-blanco@2x.png 2x',
    });
    expect(logoPicture(id, 'dark')?.src).toBe('/marca/logo-blanco.png');
    const out = html(h(BrandLogo, { identity: id, name: site.name }));
    expect(out).toMatch(/^<picture><source media="\(prefers-color-scheme: dark\)" srcSet="\/marca\/logo-blanco\.png 1x, \/marca\/logo-blanco@2x\.png 2x"\/><img src="\/marca\/logo-primario\.png"/);
    expect(out).toContain(`alt="${site.name}"`);
    // Without a white file, a dark background keeps the letters (a dark logo would not read on the deepest olive).
    const noWhite = brandIdentityOf({ identity: { logo: { primary: file('logo-primario') } } })!;
    expect(logoPicture(noWhite, 'dark')).toBeNull();
    expect(html(h(BrandLogo, { identity: noWhite, name: site.name, surface: 'dark' }))).not.toContain('<img');
    expect(markPicture(id, 'light')?.src).toBe('/marca/marca-primaria.png');
    expect(markPicture(id, 'dark')).toBeNull();
  });
});
