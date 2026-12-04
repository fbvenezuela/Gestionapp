import { test, expect } from '@playwright/test';
import { PAGES, fitsWidth, noSerious } from './web-helpers';

// The public website's frame (D-91, design §1–§3), with no session, at 360 px and on a desktop: the demo says it is a
// demo; the header keeps its two actions in sight and the footer its year, legal pages and «Acceso del personal»; the phone
// menu opens on the FIRST tap even without JavaScript (the old site's bug) and the content arrives whole without it;
// «Saltar al contenido» comes first; an address that does not exist gets the 404 inside the frame; nothing is indexed
// (robots.txt, meta and header); the CSP; old addresses answer 301; the sitemap and the sharing image; the desktop bar.
// (Until 19/11/2026 in web-publica.spec.ts, with the home, the news and the pages; the shared helpers are in
// web-helpers.ts.)

const DOORS = ['Buzón de ayudas', 'Reporte de vías', 'Buzón de corrupción'];

test.describe('la web pública en el teléfono (360 px)', () => {
  test('el aviso de la versión de prueba, la cabecera de una fila (el nombre y «Menú») y el pie con los buzones, el año, las legales y «Acceso del personal»', async ({ page }) => {
    await page.goto('/gestion');
    await expect(page.getByRole('complementary', { name: 'Versión de prueba' })).toHaveText(/Versión de prueba\. El contenido es de ejemplo\./);
    const header = page.getByRole('banner');
    await expect(header.getByRole('link', { name: /Freddy Bernal/ })).toHaveAttribute('href', '/');
    const menu = header.locator('summary', { hasText: 'Menú' });
    await expect(menu).toBeVisible();
    // The row is 64 px tall and «Menú» is a target of 44 × 44 or more.
    await expect.poll(async () => (await header.boundingBox())?.height).toBeLessThanOrEqual(66);
    const target = (await menu.boundingBox())!;
    expect(target.width).toBeGreaterThanOrEqual(44);
    expect(target.height).toBeGreaterThanOrEqual(44);
    // The actions of the desktop's row live in the menu on a phone.
    await expect(header.getByRole('link', { name: 'Buzones', exact: true })).toBeHidden();
    await expect(page.getByText('Hacer un reporte')).toHaveCount(0);
    const footer = page.getByRole('contentinfo');
    await expect(footer.getByText('¿Necesita ayuda, vio una vía dañada o quiere denunciar corrupción? Use los buzones.')).toBeVisible();
    for (const name of DOORS) await expect(footer.getByRole('link', { name, exact: true })).toHaveAttribute('href', '/atencion/buzones');
    for (const [name, href] of [['Consultar mi solicitud', '/atencion/consultar'], ['Casos atendidos', '/atencion/atendido'], ['Mapa de vías', '/atencion/vias/mapa']]) {
      await expect(footer.getByRole('link', { name, exact: true })).toHaveAttribute('href', href);
    }
    await expect(footer).toContainText(`© ${new Date().getFullYear()} Freddy Bernal. Todos los derechos reservados.`);
    for (const name of ['Aviso de privacidad', 'Condiciones de participación', 'Accesibilidad']) await expect(footer.getByRole('link', { name })).toBeVisible();
    // The accounts nobody has confirmed yet: one line, never a mark on each.
    await expect(footer.getByText('Estas cuentas están en proceso de confirmación.')).toBeVisible();
    await expect(footer.getByText('sin verificar')).toHaveCount(0);
    await expect(footer.getByRole('link', { name: /YouTube @FreddyBernalOficial/i })).toHaveCount(0);
    // The accounts the governor's channel links: the dead X account of the old site is not one of them.
    await expect(footer.getByRole('link', { name: /^X @freddybernal_ve/ })).toBeVisible();
    await expect(footer.locator('a[href="https://x.com/FreddyBernal"]')).toHaveCount(0);
    await footer.getByRole('link', { name: 'Acceso del personal' }).click();
    await page.waitForURL(/\/entrar/);
  });

  test('la fila de la cabecera se queda arriba al bajar; el aviso de prueba se va con la página', async ({ page }) => {
    await page.goto('/actualidad');
    await page.mouse.wheel(0, 1600);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(800);
    await expect.poll(async () => Math.round((await page.getByRole('banner').boundingBox())!.y)).toBe(0);
    await expect.poll(async () => (await page.getByRole('complementary', { name: 'Versión de prueba' }).boundingBox())!.y).toBeLessThan(-40);
  });

  test('el menú, en su orden: los tres buzones (a la dirección neutra, sin decir cuál), «Consultar mi solicitud», «Otros trámites», las secciones y los canales', async ({ page }) => {
    await page.goto('/canales');
    await page.locator('summary', { hasText: 'Menú' }).tap();
    const panel = page.getByRole('banner').locator('details > div');
    await expect(panel).toBeVisible();
    const texts = await panel.locator('h2').allTextContents();
    expect(texts).toEqual(['Buzones', 'Otros trámites', 'Secciones', 'Canales oficiales']);
    const doors = panel.getByRole('list', { name: 'Buzones' }).getByRole('link');
    await expect(doors).toHaveCount(3);
    for (const [i, name] of DOORS.entries()) {
      await expect(doors.nth(i)).toContainText(name);
      await expect(doors.nth(i)).toHaveAttribute('href', '/atencion/buzones');
    }
    await expect(panel.getByRole('link', { name: 'Consultar mi solicitud' })).toHaveAttribute('href', '/atencion/consultar');
    for (const name of ['Reportar otro problema', 'Dejar una acotación', 'Enviar una sugerencia', 'Enviar un reconocimiento']) await expect(panel.getByRole('link', { name })).toBeVisible();
    await fitsWidth(page, 'el menú abierto');
    await noSerious(page, 'el menú abierto');
    // A door: a soft navigation to the one neutral address (the mailbox is chosen only in the page's memory).
    await doors.nth(2).tap();
    await page.waitForURL((u) => u.pathname === '/atencion/buzones');
    expect(page.url()).not.toMatch(/[?#]/);
    expect(await page.title()).not.toMatch(/corrupci/i);
  });

  test('el menú del teléfono abre al primer toque, lleva a la sección y se cierra; Escape lo cierra', async ({ page }) => {
    await page.goto('/');
    const menu = page.getByRole('navigation', { name: 'Secciones' });
    await expect(menu).toBeHidden();
    await page.locator('summary', { hasText: 'Menú' }).tap();
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('link', { name: 'Transparencia' })).toBeVisible();
    await menu.getByRole('link', { name: 'Transparencia' }).tap();
    await page.waitForURL(/\/transparencia$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Documentos y cifras' })).toBeVisible();
    await expect(menu).toBeHidden();
    await page.locator('summary', { hasText: 'Menú' }).click();
    await expect(menu).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(page.locator('summary', { hasText: 'Menú' })).toBeFocused();
  });

  test('sin JavaScript: el contenido llega entero (sin esqueleto que espere un programa), la búsqueda funciona y el menú abre al primer toque', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 360, height: 760 }, hasTouch: true, isMobile: true, baseURL: test.info().project.use.baseURL });
    const page = await ctx.newPage();
    for (const [path, h1] of [['/', /Freddy Bernal/], ['/gestion?vista=linea', 'Gestión y obras'], ['/canales', 'Canales oficiales']] as const) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1, name: h1 }), path).toBeVisible();
      await expect(page.getByText('Cargando…'), path).toHaveCount(0);
    }
    await page.goto('/gestion?vista=linea');
    await expect(page.locator('main ol li time').first()).toBeVisible();
    await page.goto('/actualidad');
    await page.getByLabel('Buscar', { exact: true }).fill('salud');
    await page.getByRole('button', { name: 'Buscar' }).click();
    await expect(page.getByText(/resultados? para «salud»/)).toBeVisible();
    await page.locator('summary', { hasText: 'Menú' }).tap();
    await expect(page.getByRole('navigation', { name: 'Secciones' }).getByRole('link', { name: 'Gestión' })).toBeVisible();
    await ctx.close();
  });

  test('«Saltar al contenido» es lo primero con el teclado y lleva al contenido', async ({ page }) => {
    await page.goto('/actualidad');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Saltar al contenido' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#contenido$/);
  });

  test('una dirección que no existe: la 404 de la web, con su marco y el camino de vuelta', async ({ page }) => {
    const res = await page.goto('/2019/09/3911');
    expect(res?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1, name: 'Esta página no existe' })).toBeVisible();
    await expect(page.getByRole('banner').locator('summary', { hasText: 'Menú' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute('href', '/');
    await noSerious(page, '404');
  });
});

test.describe('buscadores, cabeceras y direcciones viejas', () => {
  test('nada se indexa en la versión de prueba: robots.txt, la meta y la cabecera', async ({ page }) => {
    const robots = await (await page.request.get('/robots.txt')).text();
    expect(robots).toMatch(/User-Agent: \*\s+Disallow: \/\s/);
    for (const p of ['/admin', '/panel', '/atencion/consultar', '/api']) expect(robots).toContain(`Disallow: ${p}`);
    expect(robots).not.toContain('Sitemap:');
    const res = await page.goto('/');
    expect(res?.headers()['x-robots-tag']).toBe('noindex, nofollow');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  });

  test('la CSP de la web permite YouTube sin cookies y el mapa; el panel no la lleva', async ({ page }) => {
    const res = await page.request.get('/actualidad');
    const csp = res.headers()['content-security-policy'];
    expect(csp).toContain('frame-src https://www.youtube-nocookie.com');
    expect(csp).toContain('https://tile.openstreetmap.org');
    expect(csp).toContain("frame-ancestors 'none'");
    expect(res.headers()['permissions-policy']).toContain('geolocation=(self)');
    expect(res.headers()['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(res.headers()['x-content-type-options']).toBe('nosniff');
    const panel = await page.request.get('/entrar');
    expect(panel.headers()['content-security-policy']).toBeUndefined();
  });

  test('las direcciones viejas con destino responden 301; la búsqueda de WordPress pasa a actualidad', async ({ page }) => {
    const bio = await page.request.get('/2014/07/biografia', { maxRedirects: 0 });
    expect(bio.status()).toBe(301);
    expect(bio.headers()['location']).toMatch(/\/gobernador$/);
    const search = await page.request.get('/?s=agua', { maxRedirects: 0 });
    expect(search.status()).toBe(301);
    expect(search.headers()['location']).toMatch(/\/actualidad\?q=agua$/);
    await page.goto('/2014/07/biografia/');
    await expect(page).toHaveURL(/\/gobernador$/);
    // The importer's rules (D-97): a later page of an old list, the feed, and an old file that was not brought (410).
    // (With the final slash Next first answers 308 to the address without it, then the 301 comes.)
    const paged = await page.request.get('/page/3', { maxRedirects: 0 });
    expect(paged.status()).toBe(301);
    expect(paged.headers()['location']).toMatch(/\/actualidad$/);
    const feed = await page.request.get('/feed', { maxRedirects: 0 });
    expect(feed.status()).toBe(301);
    expect(feed.headers()['location']).toMatch(/\/actualidad$/);
    await page.goto('/page/3/');
    await expect(page).toHaveURL(/\/actualidad$/);
    const gone = await page.request.get('/wp-content/uploads/2019/01/foto-no-traida-300x200.jpg', { maxRedirects: 0 });
    expect(gone.status()).toBe(410);
    expect(gone.headers()['x-robots-tag']).toBe('noindex');
    expect((await page.request.get('/2026/03/una-nota-que-no-existe', { maxRedirects: 0 })).status()).toBe(404);
  });

  test('sitemap.xml: solo lo publicado (secciones, notas y obras), nunca el panel', async ({ page }) => {
    const xml = await (await page.request.get('/sitemap.xml')).text();
    expect(xml).toContain('/actualidad/arranco-rehabilitacion-avenida-principal-demo</loc>');
    expect(xml).toContain('/gestion/rehabilitacion-avenida-principal-demo</loc>');
    expect(xml).not.toMatch(/balance-del-mes-demo|proxima-jornada-de-vacunacion|\/panel|\/admin|\/atencion\/consultar/);
  });

  test('la imagen para compartir y las etiquetas Open Graph', async ({ page }) => {
    const img = await page.request.get('/opengraph-image');
    expect(img.status()).toBe(200);
    expect(img.headers()['content-type']).toBe('image/png');
    await page.goto('/canales');
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /\/opengraph-image$/);
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'es_VE');
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
  });
});

test.describe('la web pública en una computadora', () => {
  test.use({ viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false });

  test('la barra de secciones marca dónde estoy; las acciones y las páginas sin problemas serios', async ({ page }) => {
    await page.goto('/gestion/rehabilitacion-avenida-principal-demo');
    const bar = page.getByRole('navigation', { name: 'Principal' });
    await expect(bar).toBeVisible();
    await expect(bar.getByRole('link', { name: 'Gestión' })).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('summary', { hasText: 'Menú' })).toBeHidden();
    // The actions' row: «Consultar mi solicitud» and «Buzones» (the one accent fill, to the neutral address).
    const header = page.getByRole('banner');
    await expect(header.getByRole('link', { name: 'Consultar mi solicitud' })).toHaveAttribute('href', '/atencion/consultar');
    await expect(header.getByRole('link', { name: 'Buzones', exact: true })).toHaveAttribute('href', '/atencion/buzones');
    for (const [path] of PAGES) {
      await page.goto(path);
      await noSerious(page, `escritorio ${path}`);
      await fitsWidth(page, `escritorio ${path}`);
    }
  });

  test('desde 1200 px, dos filas: la de acciones se queda arriba al bajar y la de secciones se va con la página', async ({ page }) => {
    await page.goto('/actualidad');
    const bar = page.getByRole('navigation', { name: 'Principal' });
    await page.mouse.wheel(0, 1400);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(600);
    await expect.poll(async () => Math.round((await page.getByRole('banner').boundingBox())!.y)).toBe(0);
    await expect.poll(async () => (await bar.boundingBox())!.y).toBeLessThan(0);
  });

  test('con nueve secciones, ni la fila de acciones ni la de secciones se salen a 1200, 1280, 1366 y 1440 px', async ({ page }) => {
    for (const width of [1200, 1280, 1366, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      // After hydration (React would drop a node added before it).
      await page.waitForLoadState('networkidle');
      // A ninth section (the site's settings allow up to twelve): a copy of the last one with a long name.
      await page.evaluate(() => {
        const list = document.querySelector('nav[aria-label="Principal"] ul')!;
        const ninth = list.lastElementChild!.cloneNode(true) as HTMLElement;
        ninth.querySelector('a')!.textContent = 'Participación ciudadana (prueba)';
        list.appendChild(ninth);
      });
      const links = page.getByRole('navigation', { name: 'Principal' }).getByRole('link');
      await expect(links).toHaveCount(9);
      for (const box of await links.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON() as DOMRect))) {
        expect(box.right, `${width}: una sección se sale`).toBeLessThanOrEqual(width);
      }
      // The actions' row stays one row of 64 px, with both actions inside the screen.
      const header = page.getByRole('banner');
      expect(Math.round((await header.boundingBox())!.height), `${width}: la fila de acciones`).toBeLessThanOrEqual(65);
      for (const name of ['Consultar mi solicitud', 'Buzones']) {
        const b = (await header.getByRole('link', { name, exact: true }).boundingBox())!;
        expect(b.x + b.width, `${width}: ${name}`).toBeLessThanOrEqual(width);
      }
      await fitsWidth(page, `${width} px con nueve secciones`);
    }
  });
});
