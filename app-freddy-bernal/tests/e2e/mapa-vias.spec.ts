import { expect, test, type Page } from '@playwright/test';
import { fitsWidth, noSerious } from './web-helpers';

// The public road map (/atencion/vias/mapa, decisions 10 and 11 of 03/12/2026): aggregates only (cells of 0.01° with 3
// or more reports, the table «Por municipio»), never a code, a text, a contact or an exact point; the table and the
// period filter work without JavaScript; no serious accessibility problem at 360 and 1280 px. The invented seed has
// three cells with 3 or more vías reports (San Cristóbal, Cárdenas and Junín).

async function quietTiles(page: Page) {
  const tiles: string[] = [];
  await page.route(/tile\.openstreetmap\.org/, (route) => {
    tiles.push(route.request().url());
    return route.fulfill({ status: 204, body: '' });
  });
  return tiles;
}

test.describe('el mapa público de vías', () => {
  test('solo agregados: las zonas con tres o más, sin códigos, textos ni puntos exactos', async ({ page }) => {
    const tiles = await quietTiles(page);
    const res = await page.goto('/atencion/vias/mapa');
    await expect(page.getByRole('heading', { level: 1, name: 'Mapa de vías' })).toBeVisible();
    const html = (await res!.text()) + (await page.content());
    expect(html).not.toMatch(/AC-[0-9A-Z]{4}-/);
    expect(html).not.toMatch(/\(demo\)|Sector la loma|Hueco profundo|demo\.test/);
    // Nothing finer than the cell: no coordinate with four decimals or more.
    expect(html).not.toMatch(/-?7[0-9]\.\d{4,}|-?7\.\d{4,}/);
    const map = page.locator('[data-road-map]');
    await expect(map).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('.mapa-vias-celda')).toHaveCount(Number(await map.getAttribute('data-cells')));
    expect(Number(await map.getAttribute('data-cells'))).toBeGreaterThanOrEqual(3);
    // Each marker: only chips with counts; not interactive.
    for (const m of await page.locator('.mapa-vias-celda').all()) {
      await expect(m).not.toHaveClass(/leaflet-interactive/);
      expect((await m.innerText()).replace(/\s+/g, ' ')).toMatch(/^([•→✓] \d+ ?)+$/);
    }
    await expect(page.locator('.leaflet-popup')).toHaveCount(0);
    await expect(page.getByText('© OpenStreetMap').first()).toBeVisible();
    expect(tiles.every((u) => /^https:\/\/tile\.openstreetmap\.org\//.test(u))).toBe(true);
    const rows = page.locator('[data-municipalities] tbody tr');
    expect(await rows.count()).toBeGreaterThan(3);
    await fitsWidth(page, 'mapa de vías 360');
    await noSerious(page, 'mapa de vías 360');
  });

  test('a 1280 px, sin problemas de accesibilidad y sin desplazamiento lateral', async ({ page }) => {
    await quietTiles(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/atencion/vias/mapa?periodo=todo');
    await expect(page.getByRole('link', { name: 'Desde el inicio' })).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('[data-road-map]')).toBeVisible({ timeout: 30_000 });
    await fitsWidth(page, 'mapa de vías 1280');
    await noSerious(page, 'mapa de vías 1280');
  });

  test('sin JavaScript: la tabla por municipio y el filtro del período', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 360, height: 760 } });
    const page = await ctx.newPage();
    await page.goto('/atencion/vias/mapa');
    await expect(page.locator('[data-municipalities]')).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /Municipio/ })).toBeVisible();
    await expect(page.locator('.leaflet-container')).toHaveCount(0);
    const before = await page.locator('[data-total]').innerText();
    await page.getByRole('link', { name: 'Últimos 30 días' }).click();
    await expect(page).toHaveURL(/periodo=30d/);
    await expect(page.getByRole('link', { name: 'Últimos 30 días' })).toHaveAttribute('aria-current', 'page');
    expect(await page.locator('[data-total]').innerText()).not.toBe(before);
    await ctx.close();
  });
});
