// Main screens: mood search (presets, typing, title search, voice), trending, genres and lists.
import { test, expect, isTv, openFilters } from './fixtures.js';

test('mood search from a preset shows a poster grid', async ({ page, shot }, testInfo) => {
  await page.goto('./#mood');
  await expect(page.locator('#moodInput')).toBeVisible();
  await expect(page.locator('#tonight .card')).toHaveCount(3);
  await shot('01-mood-home');

  if (isTv(testInfo)) {
    // With a remote, the first preset already has the focus: OK starts the search.
    await expect(page.locator('#presets .chip').first()).toBeFocused();
    await page.keyboard.press('Enter');
  } else {
    // The service chips (Netflix, Prime Video, Disney+) come from the mocked provider list.
    await openFilters(page, 'services');
    await expect(page.locator('#filterBox .pchip img').first()).toBeVisible();
    await openFilters(page, 'type');
    await expect(page.locator('#fp-services')).toBeHidden(); // one panel at a time
    await page.locator('[data-panel="type"]').click();
    // Clicking the empty field lists the examples.
    await page.locator('#moodInput').click();
    await page.locator('#sugg .sg').first().click();
  }
  await expect(page.locator('#moodOut .card').first()).toBeVisible();
  expect(await page.locator('#moodOut .card').count()).toBeGreaterThan(5);
  await expect(page.locator('#moodOut .understood')).toContainText(/.+/);
  if (isTv(testInfo)) {
    // Down arrow from the presets reaches the posters (the page scrolls with the focus).
    for (let i = 0; i < 12 && !(await page.evaluate(() => document.activeElement?.classList.contains('card'))); i++) await page.keyboard.press('ArrowDown');
    await expect(page.locator('#moodOut .card:focus')).toHaveCount(1);
    await expect(page.locator('#moodOut .card:focus')).toBeInViewport();
    await page.waitForTimeout(600); // smooth scrolling
  } else {
    await page.locator('#moodOut .understood').evaluate((el) => el.scrollIntoView({ block: 'start' }));
  }
  await shot('02-mood-results');
});

test('typing a mood suggests presets, then "Show more" adds posters', async ({ page }) => {
  await page.goto('./#mood');
  await page.locator('#moodInput').fill('comédie');
  await expect(page.locator('#sugg .sg').first()).toBeVisible();
  await page.locator('#moodInput').press('Enter');
  const cards = page.locator('#moodOut .card');
  await expect(cards.first()).toBeVisible();
  const before = await cards.count();
  await page.locator('.all-btn').click();
  await page.locator('.more-btn').click();
  await expect(page.locator('.more-row')).toBeVisible();
  await expect.poll(async () => (await cards.count()) > before || await page.locator('.more-row .hint').isVisible()).toBe(true);
});

test('title search suggests titles with posters', async ({ page, shot }) => {
  await page.goto('./#mood');
  await page.locator('#modeSeg [data-m="title"]').click();
  await page.locator('#moodInput').fill('brume');
  const sugg = page.locator('#sugg .sg.title');
  await expect(sugg.first()).toContainText('Brume sur Saint-Malo');
  await shot('03-title-suggestions');
  await sugg.first().click();
  await expect(page.locator('#detail h2')).toContainText('Brume sur Saint-Malo');
});

test('voice button fills the field and starts the search', async ({ page, shot }) => {
  await page.goto('./#mood');
  const mic = page.locator('#micBtn');
  await expect(mic).toBeVisible();
  await mic.click();
  await expect(page.locator('#voiceMsg')).toBeVisible();
  await expect(mic).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#moodInput')).toHaveValue('comédie drôle et légère');
  await shot('04-voice-listening');
  await expect(page.locator('#moodOut .card').first()).toBeVisible();
  await expect(mic).toHaveAttribute('aria-pressed', 'false');
  expect(await page.evaluate(() => window.__speechLang)).toBe('fr-FR');
});

test('trending, genres and lists pages', async ({ page, shot }) => {
  await page.goto('./#trending');
  await expect(page.locator('#trendOut .card').first()).toBeVisible();
  await shot('05-trending');

  await page.goto('./#genres');
  await expect(page.locator('#genreOut .card').first()).toBeVisible();
  await page.locator('.chips .chip[data-g="18"]').click();
  await expect(page.locator('.chips .chip[data-g="18"]')).toHaveClass(/on/);
  await expect(page.locator('#genreOut .card').first()).toBeVisible();
  await shot('06-genres');

  await page.goto('./#lists');
  await expect(page.locator('#listOut .empty')).toBeVisible();
});
