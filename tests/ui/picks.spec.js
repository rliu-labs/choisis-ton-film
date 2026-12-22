// Three picks with reasons, "Who is watching?", removable tags and sagas.
import { test, expect } from './fixtures.js';

const search = async (page, q) => {
  await page.goto('./#mood');
  await page.locator('#moodInput').fill(q);
  await page.locator('#moodInput').press('Enter');
  await expect(page.locator('#moodOut .picks .card')).toHaveCount(3);
};

test('three picks with reasons, the rest on request', async ({ page, shot }) => {
  await search(page, 'comédie drôle');
  await expect(page.locator('#moodOut .picks .reason').first()).toBeVisible();
  await expect(page.locator('.all-res .card').first()).toBeHidden();
  await page.locator('.understood').evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await shot('20-three-picks');
  const first = await page.locator('#moodOut .picks .card').first().getAttribute('data-id');
  await page.locator('.three-next').click();
  await expect(page.locator('#moodOut .picks .card').first()).not.toHaveAttribute('data-id', first);
  await page.locator('.all-btn').click();
  await expect(page.locator('.all-res .card').first()).toBeVisible();
});

test('a tag can be removed, and "who is watching" is not stored', async ({ page, context }) => {
  await search(page, 'soirée cosy drôle');
  const funny = page.locator('.tag[data-drop="mood:funny"]');
  await funny.click();
  await expect(funny).toHaveCount(0);
  await expect(page.locator('.tag[data-drop="mood:cozy"]')).toBeVisible();
  await page.locator('.wchip[data-w="family"]').click();
  await expect(page.locator('.tag[data-drop="age"]')).toBeVisible();
  expect(context.tmdbCalls.urls.some((u) => u.searchParams.get('certification.lte'))).toBe(true);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('family');
  await page.locator('.tag[data-drop="age"]').click();
  await expect(page.locator('.tag[data-drop="age"]')).toHaveCount(0);
});

test('a saga is shown in order with the missing part', async ({ page, shot }) => {
  await page.goto('./#title/movie/111');
  await expect(page.locator('.saga li')).toHaveCount(2);
  await expect(page.locator('.saga-missing')).toContainText('Orbite Basse');
  await page.locator('.saga').evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await shot('21-saga');
  await page.locator('.saga li button').first().click();
  await expect(page.locator('#detail h2')).toContainText('Orbite Basse');
});
