// Title page: lists, rating, country, trailer, cast and person pages.
import { test, expect, isTv } from './fixtures.js';

async function openFirstTrending(page, testInfo) {
  await page.goto('./#trending');
  const card = page.locator('#trendOut .card').first();
  await expect(card).toBeVisible();
  if (isTv(testInfo)) {
    await expect(card).toBeFocused(); // TV mode puts the focus on the first poster
    await page.keyboard.press('Enter');
  } else {
    await card.click();
  }
  await expect(page.locator('#detail .rating')).toBeVisible();
}

test('title page: add to list, rate, change country', async ({ page, shot }, testInfo) => {
  await openFirstTrending(page, testInfo);
  const dlg = page.locator('#detail');
  await expect(dlg.locator('h2')).toContainText('Le Dîner des Malins');
  await expect(dlg.locator('.backdrop')).toBeVisible();
  await expect(dlg.locator('.where summary')).toContainText('Netflix');
  await shot('07-detail');
  await dlg.locator('.where summary').click();
  await expect(dlg.locator('.prov img').first()).toBeVisible();

  await dlg.locator('[data-s="towatch"]').click();
  await expect(dlg.locator('[data-s="towatch"]')).toHaveAttribute('aria-pressed', 'true');
  await dlg.locator('.star[data-r="4"]').click();
  await expect(dlg.locator('.star.on')).toHaveCount(4);
  await expect(dlg.locator('[data-s="seen"]')).toHaveAttribute('aria-pressed', 'true'); // rating marks it as seen

  await dlg.locator('#detailCountry').selectOption('BE');
  await expect(dlg.locator('.prov img[alt="Prime Video"]')).toBeVisible();
  await dlg.locator('#detailCountry').selectOption('FR');

  await dlg.locator('.close').click();
  await expect(dlg).not.toBeVisible();
  await page.goto('./#genres');
  await page.goto('./#trending');
  await expect(page.locator('#trendOut .card').first().locator('.badge.seen')).toBeVisible();

  await page.goto('./#lists');
  await page.locator('.seg button[data-v="seen"]').click();
  await expect(page.locator('#listOut .card')).toHaveCount(1);
  await expect(page.locator('#listOut .card .mine')).toHaveText('★★★★☆');
});

test('trailer plays inside the title page and stops on close', async ({ page, shot }, testInfo) => {
  await openFirstTrending(page, testInfo);
  const dlg = page.locator('#detail');
  await dlg.locator('[data-trailer]').click();
  const frame = dlg.locator('.player iframe');
  await expect(frame).toBeVisible();
  await expect(frame).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/test-trailer\?autoplay=1/);
  await expect(page.frameLocator('#detail .player iframe').getByText('Simulated trailer')).toBeVisible();
  await expect(dlg.locator('.yt a')).toHaveAttribute('href', /youtube\.com\/watch\?v=test-trailer/);
  await dlg.locator('.player').scrollIntoViewIfNeeded();
  await shot('08-trailer');
  await dlg.locator('[data-trailer]').click();
  await expect(frame).toHaveCount(0);
  await dlg.locator('[data-trailer]').click();
  await expect(frame).toBeVisible();
  if (isTv(testInfo)) await page.keyboard.press('Escape'); else await dlg.locator('.close').click();
  await expect(dlg).not.toBeVisible();
  await expect(page.locator('#detail iframe')).toHaveCount(0); // emptied, so the video stops
});

test('cast photo opens the person page', async ({ page, shot }, testInfo) => {
  await openFirstTrending(page, testInfo);
  const dlg = page.locator('#detail');
  await expect(dlg.locator('.cast .person')).toHaveCount(6);
  await expect(dlg.locator('.cast .noface').first()).toBeVisible(); // no photo -> initials
  await dlg.locator('.cast .person').first().scrollIntoViewIfNeeded();
  await shot('09-detail-cast');
  await dlg.locator('.cast .person').first().click();

  await expect(page).toHaveURL(/#person\/501$/);
  await expect(page.locator('.person-head h2')).toHaveText('Camille Roussel');
  await expect(page.locator('.person-head .hint')).toContainText('Nantes');
  await expect(page.locator('#personOut .card')).toHaveCount(14); // 14 roles, plus a directing credit on a title already listed
  await shot('10-person');

  await page.locator('#bioMore').click();
  await expect(page.locator('#bioMore')).toHaveCount(0);
  await page.locator('#personBack').click();
  await expect(page).toHaveURL(/#trending$/);
});
