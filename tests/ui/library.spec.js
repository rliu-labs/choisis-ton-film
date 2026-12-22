// Followed people, custom lists, private notes and rewatch dates.
import { test, expect } from './fixtures.js';

test('custom list, private note and rewatch on a title page', async ({ page, shot }) => {
  await page.goto('./#title/movie/101');
  const dlg = page.locator('#detail');
  await dlg.locator('[data-s="seen"]').click();
  await dlg.locator('#addView').click();
  await expect(dlg.locator('.views li')).toHaveCount(1);
  await dlg.locator('[data-plus]').click();
  await dlg.locator('#listName').fill('Halloween');
  await dlg.locator('#newList button').click();
  await expect(dlg.locator('[data-list][aria-pressed="true"]')).toHaveText('Halloween');
  await dlg.locator('#noteText').fill('<b>à revoir</b>');
  await dlg.locator('.note').evaluate((el) => el.scrollIntoView({ block: 'end' }));
  await shot('31-note-lists');
  await page.reload();
  await page.goto('./#title/movie/101');
  await expect(dlg.locator('#noteText')).toHaveValue('<b>à revoir</b>');
  await dlg.locator('.close').click();
  await page.goto('./#lists');
  await page.locator('.seg [data-v="custom"]').click();
  await expect(page.locator('.custom h3')).toContainText('Halloween (1)');
  await page.locator('[data-del]').click();
  await expect(page.locator('.custom')).toHaveCount(1);
  await page.locator('[data-del]').click();
  await expect(page.locator('.custom')).toHaveCount(0);
});

test('following a person and getting a release alert', async ({ page, shot }) => {
  await page.goto('./#person/501');
  await page.locator('#followPerson').click();
  await expect(page.locator('#followPerson')).toHaveAttribute('aria-pressed', 'true');
  await shot('32-follow');
  await page.goto('./#lists');
  await page.locator('.seg [data-v="people"]').click();
  await expect(page.locator('.people')).toContainText('Camille Roussel');
  // As if followed long ago and not checked today.
  await page.evaluate(() => {
    const p = JSON.parse(localStorage.getItem('cine.people'));
    Object.assign(p[501], { since: '2000-01-01', checked: 0 });
    localStorage.setItem('cine.people', JSON.stringify(p));
  });
  await page.goto('./#mood');
  await page.reload();
  await expect(page.locator('#alerts')).toContainText('Camille Roussel', { timeout: 10_000 });
});
