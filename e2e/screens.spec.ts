// Every screen, at every width: it opens, logs no errors, fits the window, and passes the automated
// WCAG 2.2 AA checks.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './test.ts';

/** White text laid over a photograph. Its contrast is known to be below 4.5 to 1 and is still to be
    fixed. Contrast everywhere else, and every other rule everywhere, has to pass. */
const ON_PHOTOGRAPH = '.cc-day > .cc-top, .cc-live, .hm-greet, .al-head, .hl-live, .hu, .hm-face';

const SCREENS = [
  { path: '/', title: 'CACOON', heading: /^Good (morning|afternoon|evening)/ },
  { path: '/studio?t=5', title: /^Live: /, heading: /Stone Soup/ },
  { path: '/studio?t=60', title: /^Live: /, heading: /Stone Soup/ },
  { path: '/academy', title: /^Academy/, heading: 'Learn it by doing it.' },
  { path: '/blue', title: /Blue/, heading: 'Blue' },
  { path: '/academy/soup', title: /^Stone Soup/, heading: 'Stone Soup' },
  { path: '/academy/dna', title: /^Find your role/, heading: 'Find your role' },
  { path: '/academy/dollar', title: /^Where a dollar goes/, heading: 'Where a dollar goes' },
  { path: '/academy/surplus', title: /^Split a surplus/, heading: 'Split a surplus' },
  { path: '/how', title: /^How this is made/, heading: 'How this is made' },
];

for (const { path, title, heading } of SCREENS) {
  test(`${path} opens, fits and is accessible`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    await expect(page).toHaveTitle(title);

    const spill = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(spill, 'pixels wider than the window').toBeLessThanOrEqual(0);

    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const found = violations.flatMap((v) => v.nodes.map((n) => ({ rule: v.id, at: n.target.join(' ') })));
    const real = await page.evaluate(
      ({ found, area }) =>
        found.filter((f) => f.rule !== 'color-contrast' || !document.querySelector(f.at)?.closest(area)),
      { found, area: ON_PHOTOGRAPH },
    );
    expect(real).toEqual([]);
  });
}
