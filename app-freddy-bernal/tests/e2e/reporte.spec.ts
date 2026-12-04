import { test, expect, type Page } from '@playwright/test';

// Reportes de comunicación (04/12/2026), on the demo server with shortcuts: the director of an alcaldía sends a
// report from a 360 px phone and the boss sees it in «Lo que se está haciendo» without reloading (polling, 5 s).
const tap = async (page: Page, label: string) => {
  await page.goto('/entrar');
  await page.getByRole('button', { name: new RegExp(`^Entrar como ${label}`) }).first().click();
  await page.waitForURL((u) => !u.pathname.startsWith('/entrar'));
};

test('el director manda un reporte y el jefe lo ve en vivo', async ({ browser }) => {
  const boss = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  await tap(boss, 'El jefe');
  await boss.goto('/reporte/en-vivo');

  const director = await (await browser.newContext({ viewport: { width: 360, height: 780 } })).newPage();
  await tap(director, 'Director de Comunicación · Alcaldía');
  await expect(director).toHaveURL(/\/reporte$/);
  await director.getByRole('link', { name: /Nuevo reporte/ }).click();
  const name = `Entrega de prueba ${Date.now()} (demo)`;
  await director.getByLabel('Nombre de la actividad').fill(name);
  await director.getByLabel('Comunidad').fill('La Concordia');
  await director.getByLabel('¿Cuántos?').fill('45');
  await director.getByRole('button', { name: 'Enviar reporte' }).click();
  await expect(director).toHaveURL(/enviado=1/);
  expect(await director.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  await expect(boss.getByText(name).first()).toBeVisible({ timeout: 20_000 });

  // Nothing else of the panel for the director.
  await director.goto('/agenda');
  await expect(director).toHaveURL(/\/reporte$/);
});
