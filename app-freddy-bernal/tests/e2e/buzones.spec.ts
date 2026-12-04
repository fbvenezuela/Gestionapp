import fs from 'node:fs';
import { expect, test, type BrowserContext, type Page, type Request } from '@playwright/test';
import { loginAs } from './helpers';
import { noSerious, fitsWidth } from './web-helpers';
import {
  AUTHORITIES_PENDING, CORRUPCION_BEFORE, CORRUPCION_FOLLOW, CORRUPCION_PROMISES, DEMO_CORRUPTION_CHECK, RECEIPT_PAPER, VIAS_POINT_CONSENT,
} from '../../src/lib/participation/mailbox-texts';

// The three mailboxes on the phone (spec of 03/12/2026, «Tests»): each one end to end with its receipt; the corruption
// receipt's sentence exactly; a consult from a NEW browser context with code + frase, answering the team's question and
// adding a photo; no request URL, Referer or document.title names the mailbox; no geolocation call and no map tile in
// corruption; no fb_dispositivo cookie; nothing in localStorage or sessionStorage after «Ya los anoté»; the complaints
// operator sees the case, the coordinator does not. Invented data only.

const CODE = /^AC-[0-9A-HJKMNP-TV-Z]{4}(-[0-9A-HJKMNP-TV-Z]{4}){3}$/;
const NAMES = /ayudas|vias|corrupcion|denuncia|peticion|buzon-de|reporte-de/i;
// A 4×3 JPEG (invented pixels).
const JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAADAAQDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDhWJZizEkk5JPeiiivjz9dSSVkf//Z',
  'base64',
);

type Watch = { requests: Request[]; tiles: string[]; geo: () => Promise<number> };

/** Every request of the page, the map tiles asked for (answered here with nothing), and how many times the page asked
 * for the location. */
async function watch(page: Page): Promise<Watch> {
  const requests: Request[] = [];
  const tiles: string[] = [];
  page.on('request', (r) => requests.push(r));
  await page.route(/tile\.openstreetmap\.org/, (route) => {
    tiles.push(route.request().url());
    return route.fulfill({ status: 204, body: '' });
  });
  await page.addInitScript(() => {
    const w = window as unknown as { __geo: number };
    w.__geo = 0;
    const g = navigator.geolocation;
    if (g) {
      const count = () => {
        w.__geo++;
      };
      g.getCurrentPosition = ((_ok: PositionCallback, fail?: PositionErrorCallback | null) => {
        count();
        fail?.({ code: 1, message: 'prueba', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as GeolocationPositionError);
      }) as Geolocation['getCurrentPosition'];
      g.watchPosition = (() => {
        count();
        return 0;
      }) as Geolocation['watchPosition'];
    }
  });
  return { requests, tiles, geo: () => page.evaluate(() => (window as unknown as { __geo: number }).__geo) };
}

/** Nothing of the page's own traffic names the mailbox: not the address, not the Referer. */
async function neutral(w: Watch, where: string) {
  for (const r of w.requests) {
    const url = new URL(r.url());
    if (!/localhost|127\.0\.0\.1/.test(url.hostname)) continue;
    expect(`${url.pathname}${url.search}${url.hash}`, `${where}: ${r.url()}`).not.toMatch(NAMES);
    const referer = (await r.allHeaders())['referer'] ?? '';
    expect(referer, `${where}: Referer de ${r.url()}`).not.toMatch(NAMES);
    expect(referer.replace(/^https?:\/\/[^/]+/, ''), `${where}: Referer con ruta`).toMatch(/^\/?$|^\/atencion\/buzones$/);
  }
}

async function openDoor(page: Page, name: string) {
  await page.goto('/atencion/buzones');
  await expect(page).toHaveTitle(/^Buzones · /);
  // The doors are buttons of the page's own script: wait until it is the browser's.
  await expect(page.locator('[data-mailboxes-ready]')).toHaveCount(1, { timeout: 30_000 });
  await page.getByRole('button', { name: new RegExp(`^${name}`) }).click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  await expect(page).toHaveURL(/\/atencion\/buzones$/);
  await expect(page).toHaveTitle(/^Buzones · /);
}

async function finish(page: Page, sendLabel: string, phrase: 'suggest' | string) {
  if (phrase === 'suggest') {
    await page.getByRole('button', { name: 'Sugerir una frase' }).click();
    await expect(page.getByLabel('Frase clave')).not.toHaveValue('');
  } else await page.getByLabel('Frase clave').fill(phrase);
  const used = await page.getByLabel('Frase clave').inputValue();
  await page.getByText('Leí el').click();
  await page.getByRole('button', { name: sendLabel }).click();
  await expect(page.getByRole('heading', { name: 'Recibido' })).toBeVisible({ timeout: 30_000 });
  const code = (await page.locator('[data-code]').textContent())!.trim();
  expect(code).toMatch(CODE);
  await expect(page.locator('[data-phrase]')).toHaveText('•••••');
  await page.getByRole('button', { name: 'Mostrar' }).click();
  await expect(page.locator('[data-phrase]')).toHaveText(used);
  await expect(page).toHaveTitle(/^Buzones · /);
  return { code, phrase: used };
}

const storageNow = (page: Page) =>
  page.evaluate(() => {
    const all = (s: Storage) => Object.fromEntries(Array.from({ length: s.length }, (_, i) => s.key(i)!).map((k) => [k, s.getItem(k)]));
    return { local: all(window.localStorage), session: all(window.sessionStorage) };
  });

/** «Ya los anoté»: back to /atencion, and the browser's storage holds nothing new (the test setup's own quiet settings
 * aside): never the code, the phrase or what was written. */
async function wiped(page: Page, before: Awaited<ReturnType<typeof storageNow>>, r: { code: string; phrase: string }) {
  await page.getByRole('button', { name: 'Ya los anoté' }).click();
  await page.waitForURL((u) => u.pathname === '/atencion');
  const after = await storageNow(page);
  expect(after).toEqual(before);
  const text = JSON.stringify(after);
  expect(text).not.toContain(r.code);
  expect(text).not.toContain(r.phrase);
}

async function noDeviceCookie(context: BrowserContext) {
  expect((await context.cookies()).map((c) => c.name)).not.toContain('fb_dispositivo');
}

let viasReceipt: { code: string; phrase: string } | null = null;
let corruptionCode = '';

test.describe('los tres buzones en el teléfono', () => {
  test('Buzón de ayudas: de punta a punta, con su comprobante y el PDF sin datos', async ({ page, context }) => {
    const w = await watch(page);
    await openDoor(page, 'Buzón de ayudas');
    const before = await storageNow(page);
    await expect(page.getByText('Pida una ayuda al despacho del gobernador. No necesita registrarse.')).toBeVisible();
    await page.getByLabel('Medicinas').check();
    await page.getByLabel('Para mí').check();
    await page.getByRole('button', { name: 'Siguiente' }).click();
    await expect(page.getByRole('heading', { name: 'Detalle y lugar' })).toBeVisible();
    await page.getByLabel('¿Qué pide?').fill('Un tratamiento para la tensión (prueba)');
    await page.getByLabel('Municipio').selectOption({ label: 'Junín' });
    await expect(page.getByText('Los informes médicos solo los ve el área que atiende su solicitud y la coordinación.')).toBeVisible();
    await page.locator('#f-attachments').setInputFiles({ name: 'receta.jpg', mimeType: 'image/jpeg', buffer: JPEG });
    await page.getByRole('button', { name: 'Siguiente' }).click();
    await expect(page.getByRole('heading', { name: 'Contacto y envío' })).toBeVisible();
    await page.getByText('Enviar como anónimo').click();
    const r = await finish(page, 'Enviar', 'suggest');
    await expect(page.getByText('Enviada')).toBeVisible({ timeout: 30_000 });
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Descargar comprobante (PDF)' }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe('comprobante.pdf');
    const pdf = fs.readFileSync((await file.path())!).toString('latin1');
    expect(pdf).toContain(r.code);
    expect(pdf).not.toContain(r.phrase.split(' ')[0]);
    expect(pdf).not.toMatch(/CreationDate|Medicinas|ayuda|20\d\d-\d\d|\/Title \(Comprobante AC/);
    await noSerious(page, 'comprobante de ayudas');
    await fitsWidth(page, 'comprobante de ayudas');
    await neutral(w, 'ayudas');
    await wiped(page, before, r);
    await noDeviceCookie(context);
  });

  test('Reporte de vías: el mapa marca con un toque, una foto, y el comprobante', async ({ page, context }) => {
    const w = await watch(page);
    await openDoor(page, 'Reporte de vías');
    const before = await storageNow(page);
    await expect(page.getByText(VIAS_POINT_CONSENT)).toBeVisible();
    const map = page.locator('.leaflet-container');
    await expect(map).toBeVisible();
    await map.click({ position: { x: 120, y: 120 } });
    await expect(page.getByText('Punto marcado.', { exact: true }).first()).toBeVisible();
    await page.getByLabel('Municipio').selectOption({ label: 'San Cristóbal' });
    await page.getByRole('button', { name: 'Siguiente' }).click();
    await page.getByLabel('Huecos', { exact: true }).check();
    await page.getByLabel('Describa en una línea').fill('Hueco grande frente a la parada (prueba)');
    await page.locator('#f-attachments').setInputFiles({ name: 'hueco.jpg', mimeType: 'image/jpeg', buffer: JPEG });
    await page.getByRole('button', { name: 'Siguiente' }).click();
    await page.getByText('Enviar como anónimo').click();
    viasReceipt = await finish(page, 'Enviar reporte', 'mi frase de prueba para la via');
    await expect(page.getByText('Enviada')).toBeVisible({ timeout: 30_000 });
    expect(w.tiles.length).toBeGreaterThan(0);
    await neutral(w, 'vías');
    await wiped(page, before, viasReceipt);
    await noDeviceCookie(context);
  });

  test('Buzón de corrupción: sin mapa ni ubicación, la frase exacta del comprobante y nada que diga el buzón', async ({ page, context }) => {
    const w = await watch(page);
    await openDoor(page, 'Buzón de corrupción');
    const before = await storageNow(page);
    await expect(page.getByText('Denuncie un hecho de corrupción. Es anónimo.')).toBeVisible();
    await expect(page.getByText(CORRUPCION_BEFORE)).toBeVisible();
    for (const p of CORRUPCION_PROMISES) await expect(page.getByText(p)).toBeVisible();
    await expect(page.getByText(CORRUPCION_FOLLOW)).toBeVisible();
    await expect(page.getByText(AUTHORITIES_PENDING).first()).toBeVisible();
    await page.getByRole('button', { name: 'Empezar' }).click();
    await expect(page.getByText('Marque la casilla para empezar.')).toBeVisible();
    await page.getByText(DEMO_CORRUPTION_CHECK).click();
    await page.getByRole('button', { name: 'Empezar' }).click();
    await expect(page.getByRole('heading', { name: '¿Qué pasó?' }).last()).toBeVisible();
    await page.getByLabel('Cobros indebidos').check();
    await page.getByLabel('Cuéntenos lo que pasó').fill('Me cobraron por un trámite que es gratuito en la oficina (prueba).');
    await page.getByLabel('En el último mes').check();
    await page.getByRole('button', { name: 'Siguiente' }).click();
    await page.getByLabel('Municipio').selectOption({ label: 'Cárdenas' });
    await page.getByRole('button', { name: 'Siguiente' }).click();
    await expect(page.getByLabel('Quiero dejar un contacto')).not.toBeChecked();
    const r = await finish(page, 'Enviar denuncia', 'suggest');
    corruptionCode = r.code;
    await expect(page.locator('[data-paper]').getByText(RECEIPT_PAPER, { exact: true })).toBeVisible();
    await expect(page.locator('[data-paper]').getByText(AUTHORITIES_PENDING)).toBeVisible();
    // No map, no location, no tile.
    expect(await page.locator('.leaflet-container').count()).toBe(0);
    expect(w.tiles).toEqual([]);
    expect(await w.geo()).toBe(0);
    await neutral(w, 'corrupción');
    await noSerious(page, 'comprobante de corrupción');
    await wiped(page, before, r);
    await noDeviceCookie(context);
  });

  test('consultar desde otro navegador con código y frase; responder la pregunta del personal y agregar una foto', async ({ browser }) => {
    test.skip(!viasReceipt, 'depende del reporte de vías de arriba');
    const ctx = await browser.newContext({ viewport: { width: 360, height: 760 }, locale: 'es-VE' });
    const page = await ctx.newPage();
    await page.goto('/atencion/consultar');
    await page.getByLabel('Código').fill(viasReceipt!.code.toLowerCase().replace(/-/g, ' '));
    await page.getByLabel('Frase clave').fill(viasReceipt!.phrase.toUpperCase());
    await page.getByRole('button', { name: 'Consultar' }).click();
    await expect(page.locator('#caso-titulo')).toHaveText(viasReceipt!.code);
    await expect(page.getByTestId('estado-solicitud')).toBeVisible();
    // A wrong phrase: the one answer.
    await ctx.clearCookies();
    await page.goto('/atencion/consultar');
    await page.getByLabel('Código').fill(viasReceipt!.code);
    await page.getByLabel('Frase clave').fill('una frase que no es la buena');
    await page.getByRole('button', { name: 'Consultar' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'No hay ninguna solicitud con esos datos.' })).toBeVisible();
    // The invented denuncia waiting for an answer (docs/DEMO.md).
    await page.getByLabel('Código').fill('AC-DEMD-9WRT-4BNE-K7QM');
    await page.getByLabel('Frase clave').fill('faro gaviota trigo canela');
    await page.getByRole('button', { name: 'Consultar' }).click();
    await expect(page.getByRole('heading', { name: 'El personal le pregunta' })).toBeVisible();
    await page.getByLabel('Su respuesta').fill('El terreno queda detrás de la cancha (prueba).');
    await page.locator('#f-info-files').setInputFiles({ name: 'prueba.jpg', mimeType: 'image/jpeg', buffer: JPEG });
    await page.getByRole('button', { name: 'Enviar información' }).click();
    await expect(page.getByText('Información enviada al personal de atención.')).toBeVisible({ timeout: 30_000 });
    expect((await ctx.cookies()).map((c) => c.name)).not.toContain('fb_dispositivo');
    await ctx.close();
  });

  test('el operador de denuncias ve la denuncia nueva; la coordinación no', async ({ page }) => {
    test.skip(!corruptionCode, 'depende de la denuncia de arriba');
    await loginAs(page, 'atencion.denuncias@demo.test');
    await page.goto(`/admin/atencion?q=${encodeURIComponent(corruptionCode)}`);
    await expect(page.getByText(corruptionCode).first()).toBeVisible();
    await page.context().clearCookies();
    await loginAs(page, 'atencion.coordinacion@demo.test');
    await page.goto(`/admin/atencion?q=${encodeURIComponent(corruptionCode)}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await page.getByText(corruptionCode).count()).toBe(0);
  });

  test('sin JavaScript: tres <details>, cada uno con su formulario; la dirección vieja de la denuncia lleva a los buzones', async ({ browser, request }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 360, height: 760 } });
    const page = await ctx.newPage();
    await page.goto('/atencion/buzones');
    await expect(page.locator('details:has(form)')).toHaveCount(3);
    await page.locator('summary', { hasText: 'Reporte de vías' }).click();
    const form = page.locator('details[open] form');
    await form.getByLabel('Huecos', { exact: true }).check();
    await form.getByLabel('Describa en una línea').fill('Hueco sin JavaScript (prueba)');
    await form.getByLabel('Municipio').selectOption({ label: 'Torbes' });
    await form.getByText('Enviar como anónimo').click();
    await form.getByText('Leí el aviso de privacidad').click();
    await form.getByRole('button', { name: 'Enviar reporte' }).click();
    await expect(page.locator('[data-receipt]')).toContainText('Recibido');
    await ctx.close();
    for (const tipo of ['peticion', 'denuncia']) {
      const res = await request.get(`/atencion/nueva?tipo=${tipo}`, { maxRedirects: 0 });
      expect(res.status(), tipo).toBe(308);
      expect(res.headers()['location'], tipo).toMatch(/\/atencion\/buzones$/);
    }
  });
});
