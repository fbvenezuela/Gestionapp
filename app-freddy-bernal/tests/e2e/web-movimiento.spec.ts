import { test, expect, type Page } from '@playwright/test';

// The website's only motion (the new look, 03/12/2026; src/components/web/reveal.tsx): the blocks below the first
// screen fade up 24 px once when they come into view. Runs in the Playwright project «motion» (the phone's motion on).
// Nothing on the first screen moves; nothing moves with «reducir movimiento»; without JavaScript the page is whole.

const states = (page: Page) =>
  page.locator('[data-w-block]').evaluateAll((els) =>
    els.map((el) => ({ reveal: el.getAttribute('data-reveal'), top: el.getBoundingClientRect().top + window.scrollY, opacity: getComputedStyle(el).opacity })),
  );

test('los bloques de más abajo esperan y suben una vez al entrar; nada de la primera pantalla se mueve', async ({ page }) => {
  await page.goto('/');
  const fold = page.viewportSize()!.height;
  await expect.poll(async () => (await states(page)).some((s) => s.reveal === 'wait')).toBe(true);
  const before = await states(page);
  // The first band (the doors) is no block to reveal, and no block that starts on the first screen waits.
  await expect(page.getByRole('region', { name: 'Freddy Bernal' })).not.toHaveAttribute('data-w-block', /.*/);
  for (const s of before.filter((x) => x.top < fold)) expect(s.reveal).toBeNull();
  for (const s of before.filter((x) => x.reveal === 'wait')) expect(Number(s.opacity)).toBe(0);
  // Scroll to the first waiting block: it comes in, whole, and stays.
  const first = page.locator('[data-w-block][data-reveal="wait"]').first();
  await first.scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 200);
  await expect(page.locator('[data-w-block][data-reveal="in"]').first()).toBeVisible();
  await expect.poll(() => page.locator('[data-w-block][data-reveal="in"]').first().evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  await page.mouse.wheel(0, -3000);
  await expect.poll(() => page.locator('[data-w-block][data-reveal="in"]').count()).toBeGreaterThan(0);
});

test('con «reducir movimiento», nada espera ni se mueve', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect((await states(page)).filter((s) => s.reveal !== null)).toEqual([]);
});

test('sin JavaScript, la página llega entera: ningún bloque escondido', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 360, height: 760 }, baseURL: test.info().project.use.baseURL });
  const page = await ctx.newPage();
  await page.goto('/');
  const all = await states(page);
  expect(all.length).toBeGreaterThan(3);
  for (const s of all) {
    expect(s.reveal).toBeNull();
    expect(s.opacity).toBe('1');
  }
  await ctx.close();
});
