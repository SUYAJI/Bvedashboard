// Every screen, at every width: it opens, logs no errors, fits the window, and passes the automated
// WCAG 2.2 AA checks.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './test.ts';

const SCREENS = [
  { path: '/?hold', title: 'CACOON', heading: /^Good (morning|afternoon|evening)/ },
  { path: '/learn/orchestrator/stone-soup?t=5', title: /^Live: /, heading: /Stone Soup/ },
  { path: '/learn/orchestrator/stone-soup?t=27', title: /^Live: /, heading: /Stone Soup/ },
  { path: '/learn/orchestrator/stone-soup?t=60', title: /^Live: /, heading: /Stone Soup/ },
  { path: '/learn?hold', title: /^Learn/, heading: 'Learn it by doing it.' },
  {
    path: '/learn/orchestrator?hold',
    title: /^The Orchestrator Podcast/,
    heading: 'The Orchestrator Podcast',
  },
  {
    path: '/learn/sovereign-ai?hold',
    title: /^Sovereign AI/,
    heading: 'Sovereign AI for Community Building',
  },
  { path: '/blue', title: /Blue/, heading: 'Blue' },
  { path: '/me?hold', title: /^Blueprint DNA/, heading: 'Blueprint DNA' },
  { path: '/learn/play?hold', title: /^Ecosystem Simulator/, heading: 'Ecosystem Simulator' },
  {
    path: '/learn/play/cooperation-builder?hold',
    title: /^Cooperation Builder/,
    heading: 'Cooperation Builder',
  },
  { path: '/learn/play/local-economy?hold', title: /^Local Economy/, heading: 'Local Economy' },
  { path: '/learn/play/blueprint-dna?hold', title: /^Blueprint DNA/, heading: 'Blueprint DNA' },
  {
    path: '/learn/play/value-distribution?hold',
    title: /^Value Distribution/,
    heading: 'Value Distribution',
  },
];

for (const { path, title, heading } of SCREENS) {
  test(`${path} opens, fits and is accessible`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    await expect(page).toHaveTitle(title);
    // Checked once the engine has answered, so what is tested is the screen and not its placeholders.
    await expect(page.locator('html[data-world="ready"]')).toHaveCount(1);

    const spill = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(spill, 'pixels wider than the window').toBeLessThanOrEqual(0);

    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const found = violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')}`));
    expect(found).toEqual([]);
  });
}

test('the trace panel is accessible when open', async ({ page }) => {
  await page.goto('/?hold');
  await page
    .getByRole('region', { name: 'Blue' })
    .getByRole('button', { name: /^Under the surface/ })
    .click();
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'Who can see it' })).toBeVisible();
  const { violations } = await new AxeBuilder({ page })
    .include('dialog')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')}`))).toEqual([]);
  const spill = await page.evaluate(() => {
    const sheet = document.querySelector('.tr-sheet')!.getBoundingClientRect();
    return Math.max(0, sheet.right - window.innerWidth, -sheet.left);
  });
  expect(spill, 'pixels of the sheet outside the window').toBe(0);
});
