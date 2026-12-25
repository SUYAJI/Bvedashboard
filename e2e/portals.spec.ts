// The eight portals: each one opens from its lens on Home and from the top bar of any screen, and
// what a member does in one is there in the others.
import type { Page } from '@playwright/test';
import { inaccessible } from './accessible.ts';
import { unreadable } from './readable.ts';
import { expect, test } from './test.ts';

const PORTALS = [
  { label: 'Learn', path: '/learn', heading: 'Learn it by doing it.' },
  { label: 'Connections', path: '/connections', heading: 'Connections' },
  { label: 'Networks', path: '/networks', heading: 'Networks' },
  { label: 'Creator', path: '/create', heading: 'Creator' },
  { label: 'Resources', path: '/resources', heading: 'Resources' },
  { label: 'Projects', path: '/projects', heading: 'Projects' },
  { label: 'Marketplace', path: '/market', heading: 'Marketplace' },
  { label: 'Focus', path: '/focus', heading: /Listening session/ },
];

const ready = (page: Page) => expect(page.locator('html[data-world="ready"]')).toHaveCount(1);
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });
const main = (page: Page) => page.getByRole('main');

test.describe('through the lenses', () => {
  // The rest of the suite asks for less motion. Here the lenses open the way most people see them.
  test.use({ contextOptions: { reducedMotion: 'no-preference' } });
  // Each goes through all eight, and a machine without a graphics card draws every opening slowly.
  test.describe.configure({ timeout: 180_000 });

  test('each lens on Home opens its portal, and the way back is one step', async ({ page }) => {
    await page.goto('/?hold');
    await ready(page);
    for (const { label, path, heading } of PORTALS) {
      await page
        .getByRole('navigation', { name: 'Portals' })
        .getByRole('link', { name: new RegExp(`^${label}`) })
        .click();
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
      // The lens has finished opening, and left nothing behind it.
      await expect(page.locator('html[data-entering]')).toHaveCount(0);
      await page.goBack();
      await expect(page.getByRole('heading', { level: 1, name: /^Good/ })).toBeVisible();
    }
  });

  test('the top bar goes from one portal to another without Home', async ({ page }) => {
    await page.goto('/focus?hold');
    await ready(page);
    for (const { label, path, heading } of PORTALS) {
      await button(page, 'Portals').click();
      const panel = page.getByRole('dialog', { name: 'Portals' });
      await panel.getByRole('link', { name: new RegExp(`^${label}`) }).click();
      await expect(page).toHaveURL(new RegExp(path));
      await expect(panel).toHaveCount(0);
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
      await expect(page.locator('html[data-entering]')).toHaveCount(0);
    }
  });
});

test('the portals panel is accessible, can be read, and closes from the keyboard', async ({ page }) => {
  await page.goto('/projects?hold');
  await ready(page);
  await button(page, 'Portals').press('Enter');
  const panel = page.getByRole('dialog', { name: 'Portals' });
  await expect(panel.getByRole('link')).toHaveCount(8);
  await page.waitForTimeout(700);
  const box = (await panel.boundingBox())!;
  const { width, height } = page.viewportSize()!;
  expect(box.x, 'inside the window on the left').toBeGreaterThanOrEqual(0);
  expect(box.x + box.width, 'and on the right').toBeLessThanOrEqual(width);
  expect(box.y + box.height, 'and at the bottom').toBeLessThanOrEqual(height);
  expect(await unreadable(page)).toEqual([]);
  expect(await inaccessible(page, 'dialog')).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await expect(button(page, 'Portals')).toBeFocused();
});

test('Connections: asking finds somebody through the people in between', async ({ page }) => {
  await page.goto('/connections?hold');
  await ready(page);
  await page.getByLabel('Who are you looking for?').fill('someone who does plumbing');
  await button(page, 'Ask').click();
  await expect(page.getByRole('heading', { name: / holds plumbing$/ })).toBeVisible();
  const agree = button(page, /^Agree with/);
  const who = (await agree.textContent())!.replace('Agree with ', '');
  await agree.click();
  await expect(agree).toHaveCount(0);
  await page.goto('/focus?hold');
  await expect(main(page).getByRole('link', { name: /plumbing/ })).toBeVisible();
  await main(page)
    .getByRole('link', { name: /plumbing/ })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: new RegExp(`^${who}`) })).toBeVisible();
});

test('Connections: somebody you know can introduce you to somebody they know', async ({ page }) => {
  await page.goto('/connections?hold');
  await ready(page);
  const far = page.locator('.cn-star.is-far').first();
  const name = await far.locator('span:nth-child(2)').textContent();
  await far.press('Enter');
  await button(page, /to introduce you$/).click();
  await expect(page.getByText(new RegExp(`^You and ${name} have been introduced`))).toBeVisible();
});

test('Networks: every pod opens, and its people lead to their pages', async ({ page }) => {
  await page.goto('/networks?hold');
  await ready(page);
  const pods = page.getByRole('region', { name: 'Pods across Portland' }).getByRole('button');
  await expect(pods).toHaveCount(12);
  for (const pod of await pods.all()) {
    const name = (await pod.locator('span').first().textContent())!;
    await pod.press('Enter');
    await expect(page.getByRole('heading', { level: 2, name: new RegExp(name) })).toBeVisible();
  }
  const person = page
    .getByRole('list', { name: /^People of/ })
    .getByRole('link')
    .first();
  const name = (await person.getAttribute('title'))!;
  await person.click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
});

test('Creator: what is typed takes shape, is posted, and hangs on the tree', async ({ page }) => {
  await page.goto('/create?hold');
  await ready(page);
  await page.getByRole('textbox').fill('I can teach guitar');
  await expect(page.getByRole('heading', { name: 'Who it fits right now' })).toBeVisible();
  await button(page, 'Post the offer').click();
  await expect(page.getByRole('heading', { name: 'Your offer is out' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'What you have put out' })).toContainText(
    'I can teach guitar',
  );
  await page.goto('/resources?hold');
  await expect(main(page)).toContainText('I can teach guitar');
});

test('Creator: a gathering is called in a real room, and is on the week it falls in', async ({ page }) => {
  await page.goto('/create?hold');
  await ready(page);
  await page.getByRole('radio', { name: 'Event' }).check();
  await page.getByRole('textbox').fill('Sunday soup for the block');
  await page.getByLabel('Where').selectOption({ label: 'The Storehouse, Buckman' });
  await expect(page.getByText('30 people')).toBeVisible();
  await button(page, 'Call the gathering').click();
  await expect(page.getByRole('heading', { name: 'Your gathering is on' })).toBeVisible();
  await page.goto('/focus?hold');
  await expect(main(page)).toContainText('Later: Sunday soup for the block');
});

test('Resources: a limb opens to what hangs on it and who holds it', async ({ page }) => {
  await page.goto('/resources?hold');
  await ready(page);
  await button(page, 'Health').press('Enter');
  await expect(page.getByRole('heading', { level: 2, name: 'Health' })).toBeVisible();
  await page.locator('summary').first().press('Enter');
  const holder = main(page).locator('details[open]').getByRole('link').first();
  const name = (await holder.textContent())!.slice(2);
  await holder.click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
});

test('Projects: a door opens, a seat is taken, and Focus holds it until it is handed back', async ({
  page,
}) => {
  await page.goto('/projects?hold');
  await ready(page);
  await button(page, /^Lents Tool Library/).press('Enter');
  await page.getByRole('link', { name: 'Go in: Lents Tool Library' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Lents Tool Library' })).toBeVisible();
  const seats = main(page).getByRole('listitem').filter({ hasText: 'Counter volunteers' });
  await seats.getByRole('button', { name: 'One hour more' }).click();
  await seats.getByRole('button', { name: /^Take 2 seats/ }).click();
  await expect(seats).toContainText('2 hours are yours');
  await page.goto('/focus?hold');
  await expect(page.getByRole('heading', { name: '4 of your 6 hours are free' })).toBeVisible();
  await button(page, 'Hand back: Lents Tool Library').click();
  await expect(page.getByRole('heading', { name: 'All 6 of your hours are free' })).toBeVisible();
});

test('Marketplace: hours are agreed a few at a time, and things are given', async ({ page }) => {
  await page.goto('/market?hold');
  await ready(page);
  const card = (name: string) => page.getByRole('article').filter({ hasText: name });
  await card('Weekend carpentry').getByRole('button', { name: 'One hour more' }).click();
  await button(page, /^Agree · 20 ?: Weekend carpentry/).click();
  await expect(card('Weekend carpentry')).toContainText('Agreed');
  await button(page, /^I’d like it ?: Surplus vegetables/).click();
  await expect(card('Surplus vegetables')).toContainText('It’s yours');
  await button(page, 'Wanted').click();
  await expect(card('Guitar lessons for a teenager')).toBeVisible();
  await expect(card('Weekend carpentry')).toHaveCount(0);
  await page.goto('/focus?hold');
  await expect(main(page)).toContainText('2 hours this week, costs 20 credits');
});

test('Focus: one thing at a time, and a yes stands on its day', async ({ page }) => {
  await page.goto('/focus?hold');
  await ready(page);
  await button(page, 'I’ll be there').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Done.' })).toBeVisible();
  await expect(page.getByRole('list', { name: 'This week' })).toContainText('Listening session');
  await button(page, 'What’s next').click();
  await expect(page.getByRole('heading', { level: 1, name: /Listening session/ })).toHaveCount(0);
  await page.getByLabel('What are you working toward this cycle?').fill('A garden for the block');
  await button(page, 'Set it').click();
  await expect(page.getByRole('region', { name: 'Working toward' })).toContainText('A garden for the block');
});

test('a photograph that is slow to come is stood in for by the picture in its lens', async ({ page }) => {
  let send = () => {};
  const sent = new Promise<void>((resolve) => (send = resolve));
  await page.route(/connections-(?!lens)[^/]*\.webp$/, async (route) => {
    await sent;
    await route.continue();
  });
  await page.goto('/connections?hold', { waitUntil: 'commit' });
  await ready(page);
  await expect(page.locator('.cc-ground .is-first')).toBeVisible();
  await expect(page.locator('.cc-ground .is-late')).toHaveCount(1);
  send();
  await expect(page.locator('.cc-ground .is-late')).toHaveCount(0);
  expect(await unreadable(page)).toEqual([]);
});

test('with less motion, a lens is a plain link', async ({ page }) => {
  await page.goto('/?hold');
  await page.getByRole('navigation', { name: 'Portals' }).getByRole('link', { name: 'Networks' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Networks' })).toBeVisible();
});
