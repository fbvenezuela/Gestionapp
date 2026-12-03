// The public website's colour roles as they really are in src/app/tokens.css (its «Web» block, 03/12/2026): read from
// the file, each mode on its own, and run through the one pair table of tests/unit/web-token-pairs.ts (every text and
// mark on every background it sits on, the map's markers, and the three public states under colour-vision simulations).
// 0 failures. Also: the two dark blocks are the same, every role exists in each mode, and the panel's tokens are not
// touched by the web's (the web uses only --w-*, the panel only --c-*).
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { MAP_ROLES, WEB_ROLES, checkWebTokens } from './web-token-pairs';

const CSS = fs.readFileSync(path.join(process.cwd(), 'src', 'app', 'tokens.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/** Every innermost rule «selector { declarations }» of the file, with the --w-* declarations it has. */
function webRules(): { selector: string; values: Record<string, string> }[] {
  const out: { selector: string; values: Record<string, string> }[] = [];
  for (const m of CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const values: Record<string, string> = {};
    for (const d of m[2].matchAll(/--w-([a-z0-9-]+)\s*:\s*([^;]+);/g)) values[d[1]] = d[2].trim();
    if (Object.keys(values).length) out.push({ selector: m[1].trim(), values });
  }
  return out;
}

function modes() {
  const rules = webRules();
  const light = rules.filter((r) => r.selector === ':root');
  const darkMedia = rules.filter((r) => r.selector === ":root:not([data-theme='light'])");
  const darkAttr = rules.filter((r) => r.selector === ":root[data-theme='dark']");
  return { rules, light, darkMedia, darkAttr };
}

const pick = (values: Record<string, string>, prefix: '' | 'map-') =>
  Object.fromEntries(
    Object.entries(values)
      .filter(([k]) => (prefix ? k.startsWith(prefix) : !k.startsWith('map-')))
      .map(([k, v]) => [k.slice(prefix.length), v]),
  );

describe('los colores de la web en tokens.css', () => {
  it('un bloque claro, el oscuro del teléfono y el oscuro elegido, iguales entre sí, y nada más con --w-', () => {
    const { rules, light, darkMedia, darkAttr } = modes();
    expect(light).toHaveLength(1);
    expect(darkMedia).toHaveLength(1);
    expect(darkAttr).toHaveLength(1);
    expect(rules).toHaveLength(3);
    // The dark block inside prefers-color-scheme is guarded so a person who chose light keeps light.
    expect(CSS).toMatch(/@media \(prefers-color-scheme: dark\) \{\s*:root:not\(\[data-theme='light'\]\) \{\s*--w-paper/);
    expect(darkAttr[0].values).toEqual(darkMedia[0].values);
  });

  it('cada rol existe en cada modo (y el mapa, solo en claro: sus mosaicos son claros)', () => {
    const { light, darkAttr } = modes();
    expect(Object.keys(pick(light[0].values, '')).sort()).toEqual([...WEB_ROLES].sort());
    expect(Object.keys(pick(darkAttr[0].values, '')).sort()).toEqual([...WEB_ROLES].sort());
    expect(Object.keys(pick(light[0].values, 'map-')).sort()).toEqual([...MAP_ROLES].sort());
    expect(Object.keys(pick(darkAttr[0].values, 'map-'))).toEqual([]);
    for (const v of [...Object.values(light[0].values), ...Object.values(darkAttr[0].values)]) expect(v).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('todos los pares de tests/unit/web-token-pairs.ts pasan con estos valores: 0 fallas', () => {
    const { light, darkAttr } = modes();
    const r = checkWebTokens({ light: pick(light[0].values, ''), dark: pick(darkAttr[0].values, ''), map: pick(light[0].values, 'map-') });
    expect(r.failures).toEqual([]);
    expect(r.pairs).toHaveLength(53 * 2 + 5);
    expect(r.separations).toHaveLength(3 * 4 * 3);
  });

  it('los valores de la especificación: papel, tinta, olivas, acento y estados', () => {
    const { light, darkAttr } = modes();
    const l = light[0].values;
    const d = darkAttr[0].values;
    expect([l.paper, l.band, l.surface, l.ink, l['ink-2'], l['olive-ink']]).toEqual(['#faf7ef', '#f1efe4', '#ffffff', '#111111', '#5c5c56', '#5c6123']);
    expect([l.deep, l['deep-hover'], l.deepest, l['on-deep'], l['on-deep-2']]).toEqual(['#33371a', '#3d4220', '#1f2210', '#ffffff', '#dadbc8']);
    expect([l.accent, l.mark, l['accent-ink'], l['accent-on-deep'], l.highlight, l.focus, l['focus-on-deep']]).toEqual([
      '#fe5a03', '#e85002', '#a63a00', '#fd943c', '#ffd380', '#5f6524', '#ffd380',
    ]);
    expect([l.rule, l['rule-strong'], l['rule-on-deep'], l['st-rec-fill'], l['st-way-fill'], l['st-fix-fill']]).toEqual([
      '#d9d6ca', '#8a8878', '#565a3a', '#ffffff', '#c79a2e', '#3f4f14',
    ]);
    expect([d.paper, d.band, d.surface, d.ink, d['ink-2'], d['olive-ink']]).toEqual(['#121410', '#1a1d15', '#20241a', '#f1f1ec', '#b9b8af', '#c5cc6e']);
    expect([d.deep, d['deep-hover'], d.deepest, d.accent, d.mark, d['accent-ink'], d.focus]).toEqual(['#262a14', '#2e3318', '#0e100a', '#ff7a33', '#ff7a33', '#ff9a5c', '#d4da7f']);
    expect([d.rule, d['rule-strong'], d['rule-on-deep'], d['st-rec-fill'], d['st-way-fill'], d['st-fix-fill']]).toEqual([
      '#33372c', '#7c7b70', '#45492c', '#20241a', '#a87a1e', '#b7cc78',
    ]);
  });

  it('la web y el panel no se pisan: el bloque de la web solo define --w-*, y las clases w-* de globals.css leen esos', () => {
    const webBlock = CSS.slice(CSS.indexOf('--w-paper'));
    expect(webBlock).not.toMatch(/--c-[a-z]/);
    const globals = fs.readFileSync(path.join(process.cwd(), 'src', 'app', 'globals.css'), 'utf8');
    for (const role of WEB_ROLES) expect(globals, role).toContain(`--color-w-${role}: var(--w-${role});`);
  });
});
