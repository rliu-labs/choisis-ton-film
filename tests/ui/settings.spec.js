// Settings: light / dark theme, display mode, services, language.
import { test, expect, isTv } from './fixtures.js';

test('light and dark themes', async ({ page, shot }) => {
  await page.goto('./#settings');
  await expect(page.locator('#themeSeg')).toBeVisible();
  await expect(page.locator('#provPick .prov-pick').first()).toBeVisible();
  await shot('11-settings-dark');

  await page.locator('#themeSeg [data-t="light"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f7f6f3');
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).not.toBe('rgb(10, 10, 13)');

  await page.goto('./#mood');
  await page.locator('#moodInput').fill('une comédie');
  await page.locator('#moodInput').press('Enter');
  await expect(page.locator('#moodOut .card').first()).toBeVisible();
  await page.locator('#moodOut .understood').evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await shot('12-mood-light');

  await page.locator('#moodOut .card').first().click();
  await expect(page.locator('#detail .rating')).toBeVisible();
  await shot('13-detail-light');
  await page.locator('#detail .close').click();

  await page.goto('./#settings');
  await page.locator('#themeSeg [data-t="dark"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.locator('#themeSeg [data-t="auto"]').click();
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', /.*/);
});

test('display setting switches TV mode on and off', async ({ page }, testInfo) => {
  await page.goto('./#settings');
  const html = page.locator('html');
  if (isTv(testInfo)) await expect(html).toHaveClass(/\btv\b/); // detected from the TV browser
  else await expect(html).not.toHaveClass(/\btv\b/);
  await page.locator('#dispSeg [data-d="tv"]').click();
  await expect(html).toHaveClass(/\btv\b/);
  await page.locator('#dispSeg [data-d="screen"]').click();
  await expect(html).not.toHaveClass(/\btv\b/);
  await page.reload();
  await expect(html).not.toHaveClass(/\btv\b/); // the choice is remembered
  await page.goto('./?tv=1#settings');
  await expect(html).toHaveClass(/\btv\b/); // ?tv=1 wins
});

test('picking a service adds it to the search filters', async ({ page }) => {
  await page.goto('./#settings');
  const canal = page.locator('#provPick .prov-pick[data-p="381"]');
  await canal.click();
  await expect(canal).toHaveAttribute('aria-pressed', 'true');
  await page.goto('./#mood');
  await expect(page.locator('#filterBox .pchip[data-p="381"]')).toContainText('Canal+');
});

test('language menu switches the interface', async ({ page }) => {
  await page.goto('./#mood');
  await page.locator('.lm-btn').click();
  await page.locator('.lm-list [data-lang="en"]').click();
  await expect(page.locator('nav a[href="#trending"]')).toHaveText('Explore');
  await expect(page.locator('html')).toHaveAttribute('lang', /en/);
});
