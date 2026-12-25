// The Ecosystem Simulator: each experience is played from beginning to end, and at every part its
// words can be read over the ground it is played on.
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { unreadable } from './readable.ts';
import { expect, test } from './test.ts';

const press = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).click();
/** The line Blue has just said. */
const blue = (page: Page) => page.getByRole('region', { name: 'Blue' });

async function begin(page: Page, id: string, title: string) {
  await page.goto(`/learn/play/${id}?hold`);
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
  await expect(page.locator('html[data-world="ready"]')).toHaveCount(1);
}

/** Nothing is cut off at the side, and all of it can be read. */
async function inOrder(page: Page, part: string) {
  await page.waitForTimeout(1200);
  const spill = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(spill, `pixels wider than the window: ${part}`).toBeLessThanOrEqual(0);
  expect(await unreadable(page), part).toEqual([]);
}

/** It is over: ten credits, a token, and nothing on the page that fails the automated checks. */
async function ended(page: Page, title: string | RegExp) {
  await expect(page.getByRole('heading', { level: 2, name: title })).toBeFocused({ timeout: 20_000 });
  await expect(blue(page)).toContainText('10 credits and a token in your Blueprint');
  await inOrder(page, 'the end');
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')}`))).toEqual([]);
}

/** Everyone who is still waiting for something. */
const waiting = (page: Page) => page.getByRole('button', { name: /^\S+ Can do .+ Needs .+$/ });
/** The people at the table, in order, with what each can do and needs. */
const table = async (page: Page) => {
  await expect(waiting(page)).toHaveCount(8);
  const texts = await waiting(page).locator('.cb-card').allInnerTexts();
  return texts.map((text) => {
    const [, who, can, needs] = /^(\S+)\s+Can do\s+(.+?)\s+Needs\s+(.+?)\s*$/s.exec(text)!;
    return { who, can, needs };
  });
};

test('Cooperation Builder: three introductions, and the pod makes the rest', async ({ page }) => {
  await begin(page, 'cooperation-builder', 'Cooperation Builder');
  await inOrder(page, 'before anyone has said anything');
  await press(page, 'Ask around');
  const people = await table(page);
  await inOrder(page, 'everyone has said it');

  const place = (who: string) => page.getByRole('button', { name: new RegExp(`^${who} `) });
  // Someone who cannot help is turned down, and it does not count.
  await place(people[0].who).click();
  await place(people.find((p) => p.who !== people[0].who && p.needs !== people[0].can)!.who).click();
  await expect(blue(page)).toContainText('Not those two.');

  // The first by dragging, the second by choosing one and then the other, the third from the keyboard.
  const introduce = people.slice(0, 3).map((p) => [p.who, people.find((o) => o.needs === p.can)!.who]);
  await place(introduce[0][0]).locator('.wv-disc').dragTo(place(introduce[0][1]).locator('.wv-disc'));
  await expect(waiting(page)).toHaveCount(7);
  await place(introduce[1][0]).click();
  await place(introduce[1][1]).click();
  await place(introduce[2][0]).focus();
  await page.keyboard.press('Enter');
  await place(introduce[2][1]).focus();
  await page.keyboard.press('Enter');
  await press(page, 'Step back');
  await ended(page, 'Eight introductions, three of them yours');
});

test('Local Economy: the same $100 at a chain, and then around a town', async ({ page }) => {
  await begin(page, 'local-economy', 'Local Economy');
  await press(page, 'Spend $100 there');
  await press(page, 'Try it another way');
  const buy = async (from: string, to: string) => {
    await page.getByRole('button', { name: new RegExp(`^${from}`) }).click();
    await page.getByRole('button', { name: new RegExp(`^${to}`) }).click();
  };
  await buy('You', 'Maya’s Market');
  await buy('Maya’s Market', 'Jordan’s Farm');
  await inOrder(page, 'the town is drawn');
  await press(page, 'Spend the same $100');
  await expect(blue(page)).toContainText('then stopped at Jordan’s Farm', { timeout: 20_000 });
  await press(page, 'Why does that matter?');
  await expect(blue(page)).toContainText('pay the farm, then the mechanic');
  await buy('Jordan’s Farm', 'Maya’s Market');
  await press(page, 'Spend it again');
  await expect(blue(page)).toContainText('It kept coming back round.', { timeout: 30_000 });
  await inOrder(page, 'the money went around');
  await press(page, 'Keep this town');
  await ended(page, /^\$100 did \$\d+ of work$/);
});

test('Blueprint DNA: two gifts make a role, and the pod is read beside it', async ({ page }) => {
  await begin(page, 'blueprint-dna', 'Blueprint DNA');
  await press(page, 'Show me');
  await inOrder(page, 'the six gifts');
  await press(page, /^Catalyst/);
  await press(page, /^Creator/);
  await press(page, 'Put them together');
  await expect(blue(page)).toContainText('Innovation Spark');
  await press(page, 'See my pod');
  await inOrder(page, 'the pod');
  await press(page, 'That is me');
  await ended(page, 'Innovation Spark');

  // Finished is kept: the shelf says so, the Blueprint holds the token, and it is not paid again.
  await press(page, 'Play it again');
  await press(page, 'Show me');
  await press(page, /^Healer/);
  await press(page, /^Connector/);
  await press(page, 'Put them together');
  await press(page, 'See my pod');
  await press(page, 'That is me');
  await ended(page, 'Community Weaver');
  await blue(page).getByRole('link', { name: 'your Blueprint' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Blueprint DNA' })).toBeVisible();
  await page.goto('/learn/play?hold');
  await expect(page.getByText('One of four played')).toBeVisible();
});

test('Value Distribution: the usual split, and one the pod will sign', async ({ page }) => {
  await begin(page, 'value-distribution', 'Value Distribution');
  await press(page, 'Show me the usual way');
  await inOrder(page, 'the usual split');
  await press(page, 'Take it all back');
  const ring = (name: string) => page.getByRole('slider', { name });
  // One ring is held down until enough is in it. The others are poured from the keyboard.
  await ring('Workers').hover();
  await page.mouse.down();
  await expect
    .poll(async () => Number(await ring('Workers').getAttribute('aria-valuenow')), { intervals: [30] })
    .toBeGreaterThanOrEqual(5);
  await page.mouse.up();
  const pour = async (name: string, shares: number) => {
    await ring(name).focus();
    for (let now = NaN; now !== shares;) {
      now = Number(await ring(name).getAttribute('aria-valuenow'));
      if (now !== shares) await page.keyboard.press(now < shares ? 'ArrowUp' : 'ArrowDown');
    }
  };
  await pour('Workers', 5);
  await pour('Community fund', 3);
  await pour('Regeneration', 3);
  await pour('Reinvestment', 9);
  await inOrder(page, 'all of it is poured');
  await press(page, 'Put it to the pod');
  await press(page, /^(Find out what it takes|Change it)$/);
  await pour('Reinvestment', 6);
  await pour('Community fund', 5);
  await pour('Regeneration', 4);
  await press(page, 'Put it to the pod');
  await ended(page, /^\$10,000, signed by twelve of twelve$/);
});

test('the addresses of the lessons these grew from still lead to them', async ({ page }) => {
  for (const [before, now] of [
    ['/academy/soup', '/learn/play/cooperation-builder'],
    ['/academy/dollar', '/learn/play/local-economy'],
    ['/academy/dna', '/learn/play/blueprint-dna'],
    ['/academy/surplus', '/learn/play/value-distribution'],
    ['/academy/else', '/learn/play'],
    ['/learn/play/nothing-here', '/learn/play'],
  ]) {
    await page.goto(before);
    await expect(page).toHaveURL(new RegExp(`${now}$`));
  }
});
