// What a visitor does on their way through: arrive, answer Blue, help a neighbour, fund a bucket,
// use the live picture, ask Blue something, take part in the session, and finish a lesson.
import type { Page } from '@playwright/test';
import { expect, test } from './test.ts';

test.describe('arriving for the first time', () => {
  test.use({ booted: false, contextOptions: { reducedMotion: 'no-preference' } });

  test('the boot sequence plays once and hands over to Home', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('progressbar', { name: 'Starting CACOON' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: /^Good / })).toBeVisible({ timeout: 30_000 });
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: /^Good / })).toBeVisible();
    await expect(page.getByRole('progressbar', { name: 'Starting CACOON' })).toHaveCount(0);
  });
});

test('the skip link is the first stop and leads to the page', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('main')).toBeVisible();
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to main content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await expect(page.locator('#main-content')).toHaveCount(1);
});

const credits = (page: Page) => page.locator('.cc-top-credits b');

test('saying yes to Blue changes the world, and the world is remembered', async ({ page }) => {
  await page.goto('/?hold');
  await expect(credits(page)).toHaveText('0');
  const blue = page.getByRole('region', { name: 'Blue' });
  await expect(blue).toContainText('2 waiting for you');
  await blue.getByRole('button', { name: 'Why me?' }).click();
  await expect(blue).toContainText('Schedule: When you are free.');
  await blue.getByRole('button', { name: 'I’ll be there' }).click();
  await expect(blue).toContainText('You are on the list');
  await page.reload();
  // The next thing Blue has is put in its place. What was answered does not come back.
  await expect(blue).toContainText('waiting for you');
  await expect(blue.getByRole('button', { name: 'Why me?' })).toBeVisible();
  await expect(blue).not.toContainText('Listening session is');
});

test('helping a neighbour shows at once, and is not something the member said', async ({ page }) => {
  await page.goto('/?hold');
  const around = page.getByRole('region', { name: 'Around you' });
  await around.getByRole('button', { name: 'Requests' }).click();
  await around.getByRole('button', { name: 'I can help' }).first().click();
  await expect(around).toContainText('You are helping');
  await page.reload();
  await expect(page.getByRole('region', { name: 'Blue' })).toContainText('waiting for you');
  await expect(page.getByRole('region', { name: 'Blue' })).not.toContainText('You said');
});

test('what the member says in the session earns credits, reaches Home, and can fund the bucket', async ({
  page,
}) => {
  await page.goto('/?hold');
  await expect(page.getByRole('button', { name: 'No credits to put in yet' })).toBeDisabled();
  await page.goto('/studio?t=42&hold');
  await page.locator('.bp-answer').first().click();
  await expect(credits(page)).toHaveText('20');
  await page.getByRole('link', { name: 'CACOON, home' }).click();
  const blue = page.getByRole('region', { name: 'Blue' });
  await expect(blue).toContainText('You said “');
  await expect(blue).toContainText('I am watching for someone it fits');
  await page.getByRole('button', { name: 'Fund with 20 credits' }).click();
  await expect(credits(page)).toHaveText('0');
  await expect(page.getByText('You have put in 20 credits.')).toBeVisible();
  // The movement is on the cohort's ledger the moment it is made.
  await page.locator('.cc-top-credits').click();
  const ledger = page.getByRole('dialog', { name: 'Your credits' });
  await expect(ledger.getByRole('table')).toContainText('backing');
  await expect(ledger).toContainText('You hold 0 and may go 50 below zero.');
  await expect(ledger).toContainText('Every account in the cohort added together comes to 0.');
  await ledger.getByRole('button', { name: 'Close' }).click();
  await expect(ledger).toHaveCount(0);
});

test('any card opens what is under its surface, by keyboard, and hands focus back', async ({ page }) => {
  await page.goto('/?hold');
  const blue = page.getByRole('region', { name: 'Blue' });
  const opener = blue.getByRole('button', { name: /^Under the surface/ });
  await opener.focus();
  await page.keyboard.press('Enter');
  const trace = page.getByRole('dialog', { name: 'Listening session' });
  await expect(trace.getByRole('heading', { name: /^What was said/ })).toBeVisible();
  await expect(trace.getByRole('heading', { name: /^How it is linked/ })).toBeVisible();
  await expect(trace.getByRole('heading', { name: 'Who can see it' })).toBeVisible();
  await expect(trace).toContainText('signature checked against their key');
  await expect(trace).toContainText('You hold a copy');
  await page.keyboard.press('Escape');
  await expect(trace).toHaveCount(0);
  await expect(opener).toBeFocused();
  // After a yes, the member's own promise is the newest record under the same card.
  await blue.getByRole('button', { name: 'I’ll be there' }).click();
  await expect(blue).toContainText('You are on the list');
  await opener.click();
  await expect(trace.locator('.tr-said li').nth(1)).toContainText('You · did:key');
});

test('every card on Home and in the session has a way under the surface', async ({ page }) => {
  await page.goto('/?hold');
  await expect(page.locator('html[data-world="ready"]')).toHaveCount(1);
  for (const region of ['Blue', 'Around you', /Stone Soup/]) {
    await expect(page.getByRole('region', { name: region }).locator('.cc-under').first()).toBeVisible();
  }
  await expect(page.locator('.hm-fund .cc-under')).toBeVisible();
  await expect(page.locator('.hu .cc-under')).toBeVisible();
  await page.goto('/studio?t=44&hold');
  await expect(page.locator('html[data-world="ready"]')).toHaveCount(1);
  await expect(page.locator('.ep-lower .cc-under')).toBeVisible();
  await expect(page.locator('.ep-blue > header .cc-under')).toBeVisible();
  await page.locator('.ep-bucket .cc-under').click();
  await expect(page.getByRole('dialog')).toContainText('A place is an agent with its own key');
});

test('days go by on their own until the member holds them', async ({ page }) => {
  await page.goto('/');
  const cycle = page.getByRole('heading', { name: /^Day \d+ of 90/ });
  await expect(cycle).toContainText('Day 1 of');
  await expect(cycle).toContainText('Day 2 of', { timeout: 30_000 });
  await page.getByRole('button', { name: 'Hold the day' }).click();
  await expect(page.getByRole('button', { name: 'Let days pass' })).toHaveAttribute('aria-pressed', 'true');
});

test('the live picture plays and pauses, and Join opens the session', async ({ page }) => {
  await page.goto('/');
  const live = page.getByRole('region', { name: /Stone Soup/ });
  await live.getByRole('button', { name: 'Play', exact: true }).click();
  await live.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(live.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await live.getByRole('link', { name: 'Join' }).click();
  await expect(page).toHaveURL(/\/studio$/);
});

test('Blue answers a question on its own page', async ({ page }) => {
  await page.goto('/blue');
  await page.getByRole('button', { name: 'Visualize this cycle' }).click();
  await expect(page.getByRole('log')).toContainText('has moved between neighbours');
});

test('the session can be listened to, watched and joined in', async ({ page }) => {
  await page.goto('/studio?t=60');
  for (const mode of ['Listen', 'Interact', 'Watch']) {
    const button = page.getByRole('button', { name: mode, exact: true });
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
  }
});

test('a lesson moves on when the member acts', async ({ page }) => {
  await page.goto('/academy');
  await page.getByRole('link', { name: /Stone Soup.*3 steps/ }).click();
  await page.getByRole('button', { name: 'Drop in the stone' }).click();
  await expect(page.getByRole('list', { name: 'Step 2 of 3' })).toBeVisible();
});

test('an address that does not exist leads Home', async ({ page }) => {
  await page.goto('/sim');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { level: 1, name: /^Good / })).toBeVisible();
});

test('a typed need is asked around, and its way through the network can be opened', async ({ page }) => {
  await page.goto('/blue?hold');
  await expect(page.getByText('Listening', { exact: true })).toBeVisible();
  const log = page.getByRole('log');
  await page.getByRole('textbox').fill('zebra husbandry');
  await page.keyboard.press('Enter');
  await expect(log).toContainText('I asked around for “zebra husbandry”');
  await expect(log).toContainText('Your stake came back');

  await page.goto('/?hold');
  const blue = page.getByRole('region', { name: 'Blue' });
  await expect(blue).toContainText('I asked around for “zebra husbandry”');
  await blue.getByRole('button', { name: /^Under the surface/ }).click();
  const trace = page.getByRole('dialog');
  await expect(trace.getByRole('heading', { name: 'The way it went' })).toBeVisible();
  await expect(trace).toContainText('SynergyFuel');
});

test('a question the pod’s rule stops shows the rule that decided, and nobody is paid', async ({ page }) => {
  await page.goto('/blue?hold');
  await expect(page.getByText('Listening', { exact: true })).toBeVisible();
  await page.getByRole('textbox').fill('A massage');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('log')).toContainText('asks for more trust between you first');

  await page.goto('/?hold');
  const blue = page.getByRole('region', { name: 'Blue' });
  await blue.getByRole('button', { name: /^Under the surface/ }).click();
  const trace = page.getByRole('dialog');
  await expect(trace.getByRole('heading', { name: 'The way it went' })).toBeVisible();
  await expect(trace.getByRole('heading', { name: /^The rule that decides/ })).toBeVisible();
  await expect(trace).toContainText('Restore the Village');
});
