// Length, age, free and "already seen" filters, "Not for me", "Pick for me" and sharing.
import { test, expect, isTv, openFilters } from './fixtures.js';

const discoverCalls = (context) => context.tmdbCalls.urls.filter((u) => u.pathname.endsWith('/discover/movie'));
const search = async (page, q) => {
  await page.locator('#moodInput').fill(q);
  await page.locator('#moodInput').press('Enter');
  await expect(page.locator('#moodOut .card').first()).toBeVisible();
};

test('length, age and free filters reach TMDB', async ({ page, context, shot }, testInfo) => {
  await page.goto('./#mood');
  await search(page, 'un film drôle');
  await openFilters(page);
  await page.locator('.dchip[data-k="runtime"][data-v="90"]').click();
  await page.locator('.dchip[data-k="age"][data-v="kids"]').click();
  await page.locator('.dchip[data-k="price"][data-v="free"]').click();
  await expect(page.locator('#filterBox .dcount')).toHaveText('3');
  await expect.poll(() => discoverCalls(context).at(-1).searchParams.get('with_watch_monetization_types')).toBe('free|ads');
  const last = discoverCalls(context).at(-1).searchParams;
  expect(last.get('with_runtime.lte')).toBe('90');
  expect(last.get('certification_country')).toBe('FR');
  expect(last.get('certification.lte')).toBe('U');
  expect(last.get('with_watch_providers')).toBeNull();
  await expect(page.locator('#moodOut .understood')).toContainText(/gratuit/i);
  if (!isTv(testInfo)) await page.locator('#fp-filters').scrollIntoViewIfNeeded();
  await shot('21-filters');
});

test('"Not for me" and "Hide seen" remove titles from suggestions', async ({ page }) => {
  await page.goto('./#mood');
  await search(page, 'une comédie');
  const first = page.locator('#moodOut .card').first();
  const name = await first.getAttribute('title');
  await first.click();
  const dlg = page.locator('#detail');
  await dlg.locator('[data-plus]').click();
  await dlg.locator('[data-hide]').click();
  await expect(dlg.locator('[data-hide]')).toHaveAttribute('aria-pressed', 'true');
  await dlg.locator('.close').click();
  await expect(page.locator(`#moodOut .card[title="${name}"]`)).toHaveCount(0);
  await page.reload();
  await search(page, 'une comédie');
  await expect(page.locator(`#moodOut .card[title="${name}"]`)).toHaveCount(0);

  // Mark the next one as seen, then hide seen titles.
  const second = page.locator('#moodOut .card').first();
  const seenName = await second.getAttribute('title');
  await second.click();
  await dlg.locator('[data-s="seen"]').click();
  await dlg.locator('.close').click();
  await expect(page.locator(`#moodOut .all-res .card[title="${seenName}"]`)).toHaveCount(1);
  await openFilters(page);
  await page.locator('.dchip[data-k="seen"][data-v="hide"]').click();
  await expect(page.locator('#moodOut .card').first()).toBeVisible();
  await expect(page.locator(`#moodOut .card[title="${seenName}"]`)).toHaveCount(0);

  // Settings: show hidden titles again.
  await page.goto('./#settings');
  await expect(page.locator('#hiddenMsg')).toContainText('1 titre');
  await page.locator('#unhideAll').click();
  await expect(page.locator('#unhideAll')).toHaveCount(0);
});

test('"Pick for me" opens a random title, with another idea', async ({ page, shot }) => {
  await page.goto('./#mood');
  await page.locator('#surpriseBtn').click();
  const dlg = page.locator('#detail');
  await expect(dlg.locator('.rating')).toBeVisible();
  await expect(dlg.locator('[data-reroll]')).toBeVisible();
  const before = await dlg.locator('h2').textContent();
  await shot('22-pick-for-me', page);
  await dlg.locator('[data-reroll]').click();
  await expect(dlg.locator('.rating')).toBeVisible();
  await expect(dlg.locator('h2')).not.toHaveText(before || '');
});

test('share a title: link or QR code, and the link opens the title page', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  await page.addInitScript(() => { navigator.share = async (d) => { window.__shared = d; }; });
  await page.goto('./#trending');
  await page.locator('#trendOut .card').first().click();
  const dlg = page.locator('#detail');
  await dlg.locator('[data-share]').click();
  // Phones use the share sheet; computers and TVs show the link and a QR code.
  await expect.poll(async () => (await dlg.locator('.share-box').count()) || (await page.evaluate(() => !!window.__shared))).toBeTruthy();
  const url = await page.evaluate(() => window.__shared?.url || document.querySelector('.share-url')?.textContent);
  expect(url).toMatch(/#title\/movie\/101$/);

  await page.goto(url.replace(/^.*#/, './#'));
  await expect(dlg.locator('h2')).toContainText('Le Dîner des Malins');
  await expect(page).toHaveURL(/#mood$/);
});

test('a shared list opens with "Add all to To watch"', async ({ page, shot }) => {
  await page.goto('./#shared/m103.t202.m105');
  await expect(page.locator('#sharedOut .card')).toHaveCount(3);
  await shot('23-shared-list');
  await page.locator('#addAll').click();
  await expect(page.locator('#addAll')).toHaveCount(0);
  await page.goto('./#lists');
  await expect(page.locator('#listOut .card')).toHaveCount(3);
  await page.locator('#shareList').click();
  await expect.poll(async () => (await page.locator('#listShareBox .share-box').count()) || (await page.evaluate(() => !!window.__shared))).toBeTruthy();
});
