// Shared Playwright fixtures: mocked network, seeded local storage and named screenshots per device.
import { test as base, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { installMocks, createRelay, fakeSpeech } from './mocks.js';

export { expect };
export const SCREENS = process.env.UI_SCREENS || 'ui-screens';
export const FAKE_KEY = 'test-key-0123456789abcdef';

// Seeds localStorage once per tab (later reloads keep what the app saved).
function seed(values) {
  if (sessionStorage.getItem('__seeded')) return;
  sessionStorage.setItem('__seeded', '1');
  for (const [k, v] of Object.entries(values)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
}

export const test = base.extend({
  // Options a test can override with test.use({ ... }).
  storage: [{ 'cine.tmdbKey': FAKE_KEY, 'cine.lang': 'fr', 'cine.region': 'FR' }, { option: true }],
  speech: ['comédie drôle et légère', { option: true }],
  tmdbState: [{}, { option: true }],

  relay: async ({}, use) => { await use(createRelay()); },

  context: async ({ context, relay, tmdbState, storage, speech }, use) => {
    context.tmdbCalls = await installMocks(context, { relay, state: tmdbState });
    await context.addInitScript(seed, storage);
    if (speech) await context.addInitScript(fakeSpeech, speech);
    await use(context);
  },

  // shot('03-detail') -> ui-screens/<device>/03-detail.png, also attached to the HTML report.
  shot: async ({ page }, use, testInfo) => {
    const dir = join(SCREENS, testInfo.project.name);
    await mkdir(dir, { recursive: true });
    await use(async (name, target = page) => {
      await settle(target);
      const path = join(dir, `${name}.png`);
      await target.screenshot({ path, animations: 'disabled', caret: 'hide' });
      await testInfo.attach(name, { path, contentType: 'image/png' });
    });
  },
});

// Waits until the images in view have loaded and the loading skeletons are gone.
export async function settle(page) {
  await page.waitForFunction(() => {
    if (document.querySelector('.skel, .sk-line, .sk-face, .sk-backdrop')) return false;
    return [...document.images].every((img) => {
      const r = img.getBoundingClientRect();
      const inView = r.bottom > 0 && r.top < innerHeight && r.width > 0;
      return !inView || (img.complete && img.naturalWidth > 0);
    });
  }, null, { timeout: 10_000 });
  await page.evaluate(() => document.fonts?.ready);
}

// Mood page: opens one of the folded filter panels ('type', 'services' or 'filters').
export const openFilters = async (page, key = 'filters') => {
  await page.locator(`[data-panel="${key}"]`).click();
  await expect(page.locator(`#fp-${key}`)).toBeVisible();
};

export const isTv = (testInfo) => testInfo.project.name === 'tv';
export const isPhone = (testInfo) => testInfo.project.name === 'phone';
