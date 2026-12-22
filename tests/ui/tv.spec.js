// Remote-control navigation (TV project only) and layout checks on every device.
import { test, expect, isTv } from './fixtures.js';

const focused = (page) => page.evaluate(() => {
  const el = document.activeElement;
  return { cls: el?.className || '', id: el?.dataset?.id || '', href: el?.getAttribute?.('href') || '', inHeader: !!el?.closest('header'), inDialog: !!el?.closest('dialog') };
});

test.describe('remote control', () => {
  test.beforeEach(({}, testInfo) => test.skip(!isTv(testInfo), 'TV only'));

  test('arrows, OK and Back on the trending grid', async ({ page, shot }) => {
    await page.goto('./#trending');
    const first = page.locator('#trendOut .card').first();
    await expect(first).toBeFocused();
    await page.waitForTimeout(300);
    await shot('18-tv-focus');

    // Right moves along the row, Down goes to the next row.
    await page.keyboard.press('ArrowRight');
    expect((await focused(page)).id).toBe('102');
    await page.keyboard.press('ArrowDown');
    const below = await focused(page);
    expect(below.cls).toContain('card');
    expect(below.id).not.toBe('102');
    await expect(page.locator('#trendOut .card:focus')).toBeInViewport();

    // OK opens the title page with the focus on its first action, Back closes it and returns to the poster.
    await page.keyboard.press('Enter');
    await expect(page.locator('#detail .rating')).toBeVisible();
    await expect.poll(async () => (await focused(page)).inDialog).toBe(true);
    expect((await focused(page)).cls).not.toContain('close');
    await page.waitForTimeout(300);
    await shot('19-tv-detail');
    await page.keyboard.press('Escape');
    await expect(page.locator('#detail')).not.toBeVisible();
    await expect.poll(async () => (await focused(page)).id).toBe(below.id);

    // Back from the content goes up to the menu, then Right moves between menu entries.
    await page.keyboard.press('Escape');
    await expect.poll(async () => (await focused(page)).href).toBe('#trending');
    await page.keyboard.press('ArrowRight');
    expect((await focused(page)).href).toBe('#lists');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowDown');
    await page.locator('.explore a[href="#genres"]').focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#genres$/);
    await expect(page.locator('#genreOut .card').first()).toBeVisible();
  });

  test('Tizen / webOS Back key codes close the title page', async ({ page }) => {
    await page.goto('./#trending');
    await expect(page.locator('#trendOut .card').first()).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#detail .rating')).toBeVisible();
    // Samsung remotes send keyCode 10009, LG remotes 461.
    await page.evaluate(() => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { keyCode: 10009, bubbles: true })));
    await expect(page.locator('#detail')).not.toBeVisible();
    await expect(page.locator('#trendOut .card').first()).toBeFocused(); // back on the poster
    await page.keyboard.press('Enter');
    await expect(page.locator('#detail .rating')).toBeVisible();
    await page.evaluate(() => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { keyCode: 461, bubbles: true })));
    await expect(page.locator('#detail')).not.toBeVisible();
  });

  test('posters and text are large enough to read from the sofa', async ({ page }) => {
    await page.goto('./#trending');
    const card = await page.locator('#trendOut .card').first().boundingBox();
    expect(card.width).toBeGreaterThanOrEqual(200);
    const fontSize = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
    expect(fontSize).toBeGreaterThanOrEqual(20);
  });
});

test('no horizontal scrolling on any page', async ({ page }) => {
  for (const hash of ['#mood', '#trending', '#genres', '#lists', '#settings', '#person/502']) {
    await page.goto(`./${hash}`);
    await page.waitForLoadState('networkidle');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow, `${hash} is wider than the screen`).toBeLessThanOrEqual(1);
  }
});
