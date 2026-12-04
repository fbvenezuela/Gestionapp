import { test, expect } from '@playwright/test';
import fb from '../../config/clients/fb.json';
import { REAL_DEMO_BANNER } from '../../src/lib/web/real-site';
import { PROGRAM, fitsWidth, noScaffolding, transfer } from './web-helpers';

// The public website's home (D-91, design §1–§3), with no session, at 360 px: the name and the office, the attention
// accesses, the figures with their source, the cases, the works, the program, the news and the channels, with no
// scaffolding and no video loaded until someone taps it; and the home's weight, measured with and without photos
// (docs/diagnostico.md problem 11: the brief's target is under 200 KB without photos).
// (Until 19/11/2026 in web-publica.spec.ts; the shared helpers are in web-helpers.ts.)

const DOORS: [string, string][] = [
  ['Buzón de ayudas', 'Medicinas, prótesis, vivienda y más'],
  ['Reporte de vías', 'Huecos, derrumbes, alumbrado'],
  ['Buzón de corrupción', 'Anónimo: sin cuenta ni teléfono'],
];

test.describe('la web pública en el teléfono (360 px)', () => {
  test('la portada: el nombre y el cargo, los tres buzones en su orden y lo de debajo, lo reportado en vías, las cifras con su fuente, los casos, la gestión, el programa, las noticias y los canales', async ({ page }) => {
    await page.goto('/');
    const main = page.getByRole('main');
    // F5: the site's name and the office, never the brand's greeting.
    await expect(main.getByRole('heading', { level: 1, name: 'Freddy Bernal' })).toBeVisible();
    await expect(main.getByText('Gobernador del estado Táchira', { exact: true })).toBeVisible();
    await expect(main.getByText(/Saludos/)).toHaveCount(0);
    // The three doors, in this order, each with its hint, all to the one neutral address.
    const doors = main.getByRole('list', { name: 'Buzones' }).getByRole('link');
    await expect(doors).toHaveCount(3);
    for (const [i, [name, hint]] of DOORS.entries()) {
      await expect(doors.nth(i)).toContainText(name);
      await expect(doors.nth(i)).toContainText(hint);
      await expect(doors.nth(i)).toHaveAttribute('href', '/atencion/buzones');
    }
    // Under them, the visible rows; then «Otros trámites», folded, with the other two.
    for (const [name, href] of [
      ['Consultar mi solicitud', '/atencion/consultar'],
      ['Reportar otro problema', '/atencion/nueva?tipo=reporte'],
      ['Dejar una acotación', '/atencion/nueva?tipo=acotacion'],
    ] as const) {
      await expect(main.getByRole('link', { name, exact: true }), name).toHaveAttribute('href', href);
    }
    const others = main.locator('summary', { hasText: 'Otros trámites' });
    await expect(main.getByRole('link', { name: 'Enviar una sugerencia' })).toBeHidden();
    await others.tap();
    await expect(main.getByRole('link', { name: 'Enviar una sugerencia' })).toHaveAttribute('href', '/atencion/nueva?tipo=sugerencia');
    await expect(main.getByRole('link', { name: 'Enviar un reconocimiento' })).toHaveAttribute('href', '/atencion/nueva?tipo=reconocimiento');
    await expect(main.getByText(/no es un servicio de emergencias/i).first()).toBeVisible();
    // The old accesses are gone: the petition and the denuncia live in their mailboxes.
    await expect(main.locator('a[href*="tipo=peticion"], a[href*="tipo=denuncia"]')).toHaveCount(0);
    // «Lo reportado y lo arreglado»: without figures yet (home-road.ts), its two links only.
    const road = main.getByRole('region', { name: 'Lo reportado y lo arreglado' });
    await expect(road.getByText('Reporte de vías', { exact: true })).toBeVisible();
    await expect(road.getByRole('link', { name: 'Ver el mapa de vías' })).toHaveAttribute('href', '/atencion/vias/mapa');
    await expect(road.getByRole('link', { name: 'Reportar una vía' })).toHaveAttribute('href', '/atencion/buzones');
    await expect(main.getByText(/Fuente: Cifra inventada para la demostración/).first()).toBeVisible();
    const h2s = ['Lo reportado y lo arreglado', 'Gestión en cifras', 'Casos atendidos', 'Gestión y obras', PROGRAM, 'Últimas publicaciones', 'Avisos de servicio', 'Canales oficiales'];
    for (const h2 of h2s) await expect(main.getByRole('heading', { level: 2, name: h2 }), h2).toBeVisible();
    // The participation block is the first band now: not drawn twice.
    await expect(main.getByRole('heading', { level: 2, name: 'Atención ciudadana' })).toHaveCount(0);
    // F1: the demo has no photos and its episodes no video: nothing of that is drawn (no empty frame with a sign).
    await noScaffolding(page, '/');
    await expect(main.getByRole('link', { name: 'Ver todas las emisiones' })).toHaveAttribute('href', '/reporte-bernal');
    // The news eyebrow is the item's first topic (the official site's sections come as topics).
    await expect(main.locator('article p', { hasText: /^Vialidad · / }).first()).toBeVisible();
    // Nothing of YouTube loads until someone taps a video: no iframe on the page.
    await expect(page.locator('iframe')).toHaveCount(0);
    // Structured data: the person and the organization; no sameAs while no account is verified.
    const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent())!) as Record<string, unknown>[];
    const person = ld.find((x) => x['@type'] === 'Person')!;
    expect(person.name).toBe('Freddy Bernal');
    expect(person.jobTitle).toMatch(/Gobernador/);
    expect(person.sameAs).toBeUndefined();
    expect(ld.some((x) => x['@type'] === 'GovernmentOrganization')).toBe(true);
  });

  test('en un teléfono de 360 × 640, la tercera puerta termina dentro de la primera pantalla', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto('/');
    const third = page.getByRole('main').getByRole('list', { name: 'Buzones' }).getByRole('link').nth(2);
    await expect(third).toContainText('Buzón de corrupción');
    const box = (await third.boundingBox())!;
    expect(box.y + box.height, 'el final de «Buzón de corrupción»').toBeLessThanOrEqual(640);
    // 72 px rows.
    for (const i of [0, 1, 2]) {
      const b = (await page.getByRole('main').getByRole('list', { name: 'Buzones' }).getByRole('link').nth(i).boundingBox())!;
      expect(Math.round(b.height), `puerta ${i + 1}`).toBeGreaterThanOrEqual(72);
    }
    await fitsWidth(page, 'la portada a 360 × 640');
  });

  test('«Reportar una vía» y una puerta navegan sin recargar a la dirección neutra, sin decir el buzón en ella', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => ((window as unknown as { __sinRecargar: boolean }).__sinRecargar = true));
    await page.getByRole('main').getByRole('list', { name: 'Buzones' }).getByRole('link').nth(1).tap();
    await page.waitForURL((u) => u.pathname === '/atencion/buzones');
    expect(page.url()).not.toMatch(/[?#]/);
    expect(await page.title()).not.toMatch(/vías|ayudas|corrupci/i);
    // A soft navigation: the page's memory (where the door's choice lives) is the same page's. Only once the mailboxes'
    // page exists (package B): to an address that is not there yet, Next loads the 404 in full.
    if ((await page.request.get('/atencion/buzones')).status() === 200) {
      expect(await page.evaluate(() => (window as unknown as { __sinRecargar?: boolean }).__sinRecargar)).toBe(true);
    } else {
      test.info().annotations.push({ type: 'pendiente', description: '/atencion/buzones aún no existe en esta rama: la navegación suave se comprueba al juntar con el paquete B.' });
    }
  });
});

test.describe('la portada en una computadora', () => {
  test.use({ viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false });

  test('desde 1024 px, las tres puertas son paneles lado a lado y sin foto ocupan el ancho', async ({ page }) => {
    for (const width of [1024, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const doors = page.getByRole('main').getByRole('list', { name: 'Buzones' }).getByRole('link');
      const boxes = await Promise.all([0, 1, 2].map(async (i) => (await doors.nth(i).boundingBox())!));
      expect(new Set(boxes.map((b) => Math.round(b.y))).size, `${width}: en una fila`).toBe(1);
      expect(boxes[0].x).toBeLessThan(boxes[1].x);
      expect(boxes[1].x).toBeLessThan(boxes[2].x);
      // No photo in the demo: the doors take the content's width.
      expect(boxes[2].x + boxes[2].width, `${width}: hasta el borde del contenido`).toBeGreaterThan(width * 0.85);
      await fitsWidth(page, `la portada a ${width}`);
    }
  });
});

// The home with the official site's content mode on, read from the INVENTED fixture (tests/fixtures/real-site, made
// when its server starts): only in the Playwright project «real-fixture», on its own server (the tag keeps it off the
// invented ones). WP3 tests the first screen with the photo here.
test('con el contenido real (el de prueba, inventado): la banda lo dice, la portada trae sus noticias y su foto se sirve desde la carpeta de prueba', { tag: '@real-fixture' }, async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText(REAL_DEMO_BANNER).first()).toBeVisible();
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { level: 1, name: fb.brand.clientName })).toBeVisible();
  await expect(main.getByText('Vecinos del municipio Lobatera estrenan una plaza con juegos infantiles (demo)').first()).toBeVisible();
  // The invented content's figures are not there: this server seeded the fixture.
  await expect(main.getByText(/Cifra inventada para la demostración/)).toHaveCount(0);
  // Its photos come from the fixture's folder (REAL_SITE_DIR; /api/archivos/web/<key>, through the image optimizer) and load.
  // The first one on the phone's page (the first band's photo shows only from 1024 px: the next test).
  const photo = main.locator('img[src*="api%2Farchivos%2Fweb"], img[src*="/api/archivos/web/"]').filter({ visible: true }).first();
  await photo.scrollIntoViewIfNeeded();
  await expect(photo).toBeVisible();
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
});

test('con el contenido real, desde 1024 px la foto va a la derecha de las puertas (columnas 9 a 12), sin nada escrito encima; en el teléfono no está en la primera franja', { tag: '@real-fixture' }, async ({ page }) => {
  const band = page.getByRole('region', { name: fb.brand.clientName });
  await page.goto('/');
  await expect(band.locator('img')).toBeHidden();
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  const img = band.locator('img');
  await expect(img).toBeVisible();
  const photo = (await img.boundingBox())!;
  const doors = band.getByRole('list', { name: 'Buzones' });
  const list = (await doors.boundingBox())!;
  expect(photo.x, 'la foto, a la derecha de las puertas').toBeGreaterThan(list.x + list.width);
  expect(photo.x + photo.width).toBeLessThanOrEqual(1280);
  // Untinted, in its own frame: its frame holds only the picture.
  expect(await img.evaluate((el) => el.parentElement!.children.length)).toBe(1);
});

test('el peso de la portada, medido con y sin fotos (meta del encargo: menos de 200 KB sin fotos)', async ({ browser }) => {
  const base = test.info().project.use.baseURL!;
  const withImages = await transfer(browser, `${base}/`, false);
  const without = await transfer(browser, `${base}/`, true);
  const kb = (n: number) => Math.round(n / 1024);
  const note =
    `portada: ${kb(withImages.bytes)} KB con fotos (${withImages.requests} pedidos) · ${kb(without.bytes)} KB sin fotos (${without.requests} pedidos, gzip de next start)` +
    ` · ${kb(without.brotli)} KB sin fotos con brotli (estimado, como sirve Vercel)` +
    ` · por tipo sin fotos: ${Object.entries(without.byType).map(([t, b]) => `${t} ${kb(b)} KB`).join(', ')}`;
  test.info().annotations.push({ type: 'peso', description: note });
  console.log(note);
  // A guard against regressions, not the target: the target (200 KB) is reported with the measurement. Since the new
  // look (03/12/2026) the web also downloads its display serif, Literata 400 latin (about 21 KB, self-hosted by Next).
  expect(without.bytes).toBeLessThan(256 * 1024);
  expect(without.byType.font ?? 0, 'Montserrat y Literata, nada más').toBeLessThan(60 * 1024);
  expect(without.byType.image ?? 0).toBe(0);
});
