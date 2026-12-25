// Every screen's words can be read over its photograph, in the morning, the afternoon and the evening.
import { unreadable } from './readable.ts';
import { expect, test } from './test.ts';

const HOURS = { morning: 9, afternoon: 14, evening: 20 };

/** Portals bring a photograph of their own, the same at any hour. */
const PORTALS = [
  { path: '/connections', onPhoto: 1 },
  { path: '/people/p-wren', onPhoto: 0 },
  { path: '/networks', onPhoto: 0 },
  { path: '/create', onPhoto: 1 },
  { path: '/resources', onPhoto: 1 },
  { path: '/projects', onPhoto: 1 },
  { path: '/projects/pj-haus-cully', onPhoto: 0 },
  { path: '/projects/pj-storehouse', onPhoto: 0 },
  { path: '/market', onPhoto: 0 },
  { path: '/focus', onPhoto: 1 },
];

for (const { path, onPhoto } of PORTALS) {
  test(`${path} can be read over its photograph`, async ({ page }) => {
    await page.goto(`${path}?hold`);
    await expect(page.locator('html[data-world="ready"]')).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('.cc-on-photo[data-tone]')).toHaveCount(onPhoto);
    // The parts of the page arrive one after another, and the mist over a place takes a moment to lift.
    await page.waitForTimeout(1600);
    for (const down of [0, 120, 700, 100_000]) {
      await page.evaluate((y) => window.scrollTo(0, y), down);
      await page.waitForTimeout(300);
      expect(await unreadable(page), `scrolled to ${down}`).toEqual([]);
    }
  });
}

for (const [part, hour] of Object.entries(HOURS)) {
  for (const path of [
    '/',
    '/learn',
    '/learn/orchestrator',
    '/learn/bioregional-design',
    '/learn/play',
    '/blue',
    '/me',
  ]) {
    test(`${path} can be read over the ${part} photograph`, async ({ page }) => {
      await page.clock.setFixedTime(new Date(2026, 11, 24, hour, 30));
      await page.goto(`${path}?hold`);
      // Words laid straight on the photograph have measured it. A series page has none: its title is on its cover.
      if (!/^\/learn\/[ob]/.test(path)) await expect(page.locator('.cc-on-photo[data-tone]')).toHaveCount(1);
      // Judged once the engine has answered, so the words are the ones a visitor reads.
      await expect(page.locator('html[data-world="ready"]')).toHaveCount(1);
      if (path === '/') await expect(page.getByRole('button', { name: 'Why me?' })).toBeVisible();
      for (const down of [0, 90, 100_000]) {
        await page.evaluate((y) => window.scrollTo(0, y), down);
        await page.waitForTimeout(200);
        expect(await unreadable(page), `scrolled to ${down}`).toEqual([]);
      }
    });
  }

  test.describe('the first visit', () => {
    test.use({ booted: false });

    test(`the first question can be read over the ${part} photograph`, async ({ page }) => {
      // With the clock stopped nothing moves on by itself.
      const now = new Date(2026, 11, 24, hour, 30);
      await page.clock.install({ time: now });
      await page.clock.pauseAt(now.getTime() + 1000);
      await page.goto('/');
      await expect(page.locator('.boot .cc-on-photo[data-tone]')).toHaveCount(1);
      // With motion reduced the sequence is over at once, and Blue is asking the first question.
      await expect(page.getByRole('heading', { name: 'What do you have?' })).toBeVisible();
      await page.waitForTimeout(600);
      expect(await unreadable(page)).toEqual([]);
    });
  });
}
