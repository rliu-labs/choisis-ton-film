// Home: the question first, three picks for tonight, then my list.
import { test, expect, isPhone, isTv, FAKE_KEY } from './fixtures.js';

const entry = (id, media_type, title, updatedAt) => ({ id, media_type, title, poster_path: `/poster-${id}.jpg`, date: '2022-01-01', vote_average: 7, genre_ids: [18], status: 'towatch', updatedAt });
const LIST = { 'movie:103': entry(103, 'movie', 'Les Étoiles de Juillet', 1), 'tv:204': entry(204, 'tv', 'Mystères à Carnac', 2) };
test.use({ storage: { 'cine.tmdbKey': FAKE_KEY, 'cine.lang': 'fr', 'cine.region': 'FR', 'cine.list': LIST } });

const ids = (page) => page.locator('#tonight .card').evaluateAll((els) => els.map((e) => `${e.dataset.type}:${e.dataset.id}`));

test('question, three picks, then my list', async ({ page, context }) => {
  await page.goto('./#mood');
  await expect(page.locator('.hero h2')).toHaveText('Envie de quoi ce soir ?');
  await expect(page.locator('header h1')).toHaveText('Choisis Ton Film');
  await expect(page.locator('#tonight .card')).toHaveCount(3);
  await expect(page.locator('#homeList .card')).toHaveCount(2);
  await expect(page.locator('#homeList .card').first()).toHaveAttribute('title', 'Mystères à Carnac'); // latest first
  const y = await page.evaluate(() => ['.hero', '#tonight', '#homeList'].map((s) => document.querySelector(s).getBoundingClientRect().top));
  expect(y).toEqual([...y].sort((a, b) => a - b));
  const before = await ids(page);
  expect(before.some((k) => LIST[k])).toBe(false); // my list is just below: not repeated
  await page.locator('#tonightNext').click();
  expect(await ids(page)).not.toEqual(before);
  // My list and tastes are applied in the browser: the request says nothing about them.
  const calls = context.tmdbCalls.urls.filter((u) => u.pathname.includes('/discover/'));
  expect(calls.length).toBe(2); // movies and series, once
  expect(calls.every((u) => !u.searchParams.get('with_genres'))).toBe(true);
});

test('the app name follows the language', async ({ page }) => {
  await page.goto('./#mood');
  await expect(page).toHaveTitle('Choisis Ton Film');
  await page.locator('#langMenu .lm-btn').click();
  await page.locator('#lmList [data-lang="en"]').click();
  await expect(page.locator('header h1')).toHaveText('Choose Your Movie');
  await expect(page).toHaveTitle('Choose Your Movie');
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', 'manifest.webmanifest');
  await page.locator('#langMenu .lm-btn').click();
  await page.locator('#lmList [data-lang="it"]').click();
  await expect(page.locator('header h1')).toHaveText('Scegli il Tuo Film');
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', 'manifest.it.webmanifest');
  const manifest = await (await page.request.get('./manifest.it.webmanifest')).json();
  expect(manifest.name).toBe('Scegli il Tuo Film');
});

test('a search replaces the picks, clearing it brings them back', async ({ page }) => {
  await page.goto('./#mood');
  await page.locator('#moodInput').fill('une comédie');
  await page.locator('#moodInput').press('Enter');
  await expect(page.locator('#moodOut .picks .card')).toHaveCount(3);
  await expect(page.locator('#tonight')).toBeHidden();
  await expect(page.locator('#homeList')).toBeHidden();
  await page.locator('#moodInput').fill('');
  await expect(page.locator('#moodOut .card')).toHaveCount(0);
  await expect(page.locator('#tonight .card')).toHaveCount(3);
  // The menu entry does the same.
  await page.locator('#moodInput').fill('une comédie');
  await page.locator('#moodInput').press('Enter');
  await expect(page.locator('#moodOut .picks .card')).toHaveCount(3);
  await page.locator('header nav a[href="#mood"]').click();
  await expect(page.locator('#moodInput')).toHaveValue('');
  await expect(page.locator('#tonight .card')).toHaveCount(3);
});

test('adding a pick puts it in my list', async ({ page }) => {
  await page.goto('./#mood');
  await page.locator('#tonight .card').first().click();
  await page.locator('#detail [data-s="towatch"]').click();
  await page.locator('#detail .close').click();
  await expect(page.locator('#homeList .card')).toHaveCount(3);
});

test('the choice of company filters the picks', async ({ page, context }) => {
  await page.goto('./#mood');
  await expect(page.locator('#tonight .card')).toHaveCount(3);
  await page.locator('.wchip[data-w="family"]').click();
  await expect.poll(() => context.tmdbCalls.urls.filter((u) => u.pathname.endsWith('/discover/movie')).at(-1).searchParams.get('certification.lte')).toBe('U');
  await expect(page.locator('#tonight .card').first()).toBeVisible();
});

test('the menu is at the bottom of a phone, at the top elsewhere', async ({ page }, testInfo) => {
  await page.goto('./#mood');
  const box = await page.locator('header nav').boundingBox();
  const h = page.viewportSize().height;
  if (isPhone(testInfo)) expect(Math.round(box.y + box.height)).toBe(h);
  else expect(box.y).toBeLessThan(h / 4);
  if (isTv(testInfo)) await expect(page.locator('#presets .chip')).toHaveCount(8);
  else await expect(page.locator('#presets')).toHaveCount(0);
});
