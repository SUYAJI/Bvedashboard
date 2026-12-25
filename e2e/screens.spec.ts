// Every screen, at every width: it opens, logs no errors, fits the window, and passes the automated
// WCAG 2.2 AA checks.
import { inaccessible } from './accessible.ts';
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
  { path: '/connections?hold', title: /^Connections/, heading: 'Connections' },
  { path: '/people/p-wren?hold', title: /^Wren Castillo/, heading: 'Wren Castillo' },
  { path: '/people/nobody?hold', title: /^Somebody/, heading: 'Nobody here goes by that name.' },
  { path: '/networks?hold', title: /^Networks/, heading: 'Networks' },
  { path: '/create?hold', title: /^Creator/, heading: 'Creator' },
  { path: '/resources?hold', title: /^Resources/, heading: 'Resources' },
  { path: '/projects?hold', title: /^Projects/, heading: 'Projects' },
  { path: '/projects/pj-haus-cully?hold', title: /^HAUS: the Cully house/, heading: 'HAUS: the Cully house' },
  { path: '/projects/nowhere?hold', title: /^A place/, heading: 'There is no place by that name.' },
  { path: '/market?hold', title: /^Marketplace/, heading: 'Marketplace' },
  { path: '/focus?hold', title: /^Focus/, heading: /./ },
  { path: '/blue', title: /Blue/, heading: 'Blue' },
  { path: '/console?hold', title: /^Overview · Console/, heading: 'Restore the Village' },
  { path: '/console/layers?hold', title: /^Layers · Console/, heading: 'Layers' },
  { path: '/console/communities?hold', title: /^Communities · Console/, heading: 'Communities' },
  { path: '/console/economics?hold', title: /^Economics · Console/, heading: 'Economics' },
  { path: '/console/academy?hold', title: /^Academy · Console/, heading: 'Orchestrator Academy' },
  { path: '/console/analytics?hold', title: /^Analytics · Console/, heading: 'Analytics' },
  { path: '/console/settings?hold', title: /^Settings · Console/, heading: 'Settings' },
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
    expect(await inaccessible(page)).toEqual([]);
  });
}

test('the trace panel is accessible when open', async ({ page }) => {
  await page.goto('/?hold');
  await page
    .getByRole('region', { name: 'Blue' })
    .getByRole('button', { name: /^Under the surface/ })
    .click();
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'Who can see it' })).toBeVisible();
  expect(await inaccessible(page, 'dialog')).toEqual([]);
  const spill = await page.evaluate(() => {
    const sheet = document.querySelector('.tr-sheet')!.getBoundingClientRect();
    return Math.max(0, sheet.right - window.innerWidth, -sheet.left);
  });
  expect(spill, 'pixels of the sheet outside the window').toBe(0);
});
