// "Date and era" panel: sort, release period and era the story takes place in (mood search and genres).
import { test, expect, isTv } from './fixtures.js';

const discoverCalls = (context) => context.tmdbCalls.urls.filter((u) => u.pathname.endsWith('/discover/movie'));

test('era and date sort narrow the mood search', async ({ page, context, shot }, testInfo) => {
  await page.goto('./#mood');
  await page.locator('#moodInput').fill('un film de science-fiction');
  await page.locator('#moodInput').press('Enter');
  await expect(page.locator('#moodOut .card').first()).toBeVisible();

  const panel = page.locator('#datePanel');
  await panel.locator('summary').click();
  await page.locator('.dchip[data-k="era"][data-v="future"]').click();
  await expect(page.locator('#datePanel .dcount')).toHaveText('1');
  await expect(page.locator('#moodOut .understood')).toContainText('Futur');
  // Only the mocked titles tagged with a "future" keyword are left.
  await expect(page.locator('#moodOut .card').first()).toBeVisible();
  const titles = await page.locator('#moodOut .card').evaluateAll((els) => els.map((e) => e.title));
  expect(titles.join(' ')).not.toContain('Le Dîner des Malins');
  const last = discoverCalls(context).at(-1);
  expect(last.searchParams.get('with_keywords')).toContain('2964');

  await page.locator('.dchip[data-k="sort"][data-v="newest"]').click();
  await expect(page.locator('#datePanel .dcount')).toHaveText('2');
  await expect.poll(() => discoverCalls(context).at(-1).searchParams.get('sort_by')).toBe('primary_release_date.desc');
  // Newest first: release years never go up.
  await expect(page.locator('#moodOut .card').first()).toBeVisible();
  const years = (await page.locator('#moodOut .all-res .card small:not(.why):not(.mine)').allTextContents()).map((s) => Number((s.match(/\d{4}/) || [0])[0]));
  expect(years).toEqual([...years].sort((a, b) => b - a));
  if (!isTv(testInfo)) await panel.scrollIntoViewIfNeeded();
  await shot('20-date-era');

  // Kept after a reload, then reset.
  await page.reload();
  await expect(page.locator('#datePanel .dcount')).toHaveText('2');
  await page.locator('#datePanel summary').click();
  await page.locator('.dreset').click();
  await expect(page.locator('#datePanel .dcount')).toHaveCount(0);
});

test('a decade in the sentence filters the release dates', async ({ page, context }) => {
  await page.goto('./#mood');
  await page.locator('#moodInput').fill('une comédie des années 2010');
  await page.locator('#moodInput').press('Enter');
  await expect(page.locator('#moodOut .understood')).toContainText('Années 2010');
  const last = discoverCalls(context).at(-1);
  expect(last.searchParams.get('primary_release_date.gte')).toBe('2010-01-01');
  expect(last.searchParams.get('primary_release_date.lte')).toBe('2019-12-31');
});

test('genres page uses the same panel', async ({ page, context }) => {
  await page.goto('./#genres');
  await expect(page.locator('#genreOut .card').first()).toBeVisible();
  await page.locator('#datePanel summary').click();
  await page.locator('.dchip[data-k="release"][data-v="2020"]').click();
  await expect.poll(() => discoverCalls(context).at(-1)?.searchParams.get('primary_release_date.gte')).toBe('2020-01-01');
  await expect(page.locator('#datePanel')).toHaveAttribute('open', '');
  await expect(page.locator('.dchip[data-k="release"][data-v="2020"]')).toHaveAttribute('aria-pressed', 'true');
  const years = (await page.locator('#genreOut .card small:not(.why):not(.mine)').allTextContents()).map((s) => Number((s.match(/\d{4}/) || [0])[0]));
  expect(years.length).toBeGreaterThan(0);
  expect(years.every((y) => y >= 2020)).toBe(true);
});
