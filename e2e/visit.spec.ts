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
  const blue = page.getByRole('region', { name: 'Blue' });
  await expect(blue).toContainText('3 waiting for you');
  await blue.getByRole('button', { name: 'Why me?' }).click();
  await expect(blue).toContainText('your blueprint lists hosting');
  await blue.getByRole('button', { name: 'Join' }).click();
  await expect(blue).toContainText('You are on the crew at');
  await expect(blue).toContainText('2 waiting for you');
  await page.reload();
  await expect(blue).toContainText('2 waiting for you');
  await expect(blue).not.toContainText('invited you');
});

test('answering a request and funding a bucket both show at once', async ({ page }) => {
  await page.goto('/?hold');
  await expect(credits(page)).toHaveText('90');
  const around = page.getByRole('region', { name: 'Around you' });
  await around.getByRole('button', { name: 'Requests' }).click();
  await around.getByRole('button', { name: 'I can help' }).first().click();
  await expect(around).toContainText('You are helping');
  await page.getByRole('button', { name: 'Fund with 20 credits' }).click();
  await expect(credits(page)).toHaveText('70');
  await expect(page.getByText('You have put in 20 credits.')).toBeVisible();
  // Helping someone is an answer, not something the member said for themselves.
  await page.reload();
  await expect(page.getByRole('region', { name: 'Blue' })).toContainText('waiting for you');
  await expect(page.getByRole('region', { name: 'Blue' })).not.toContainText('in the session');
});

test('what the member says in the session reaches Home', async ({ page }) => {
  await page.goto('/studio?t=42&hold');
  await page.locator('.bp-answer').first().click();
  await expect(credits(page)).toHaveText('110');
  await page.getByRole('link', { name: 'CACOON, home' }).click();
  const blue = page.getByRole('region', { name: 'Blue' });
  await expect(blue).toContainText('You said “');
  await expect(blue).toContainText('in the session');
});

test('any card opens what is under its surface, by keyboard, and hands focus back', async ({ page }) => {
  await page.goto('/?hold');
  const opener = page.getByRole('button', { name: /^Under the surface: .*invited you$/ });
  await opener.focus();
  await page.keyboard.press('Enter');
  const trace = page.getByRole('dialog', { name: /invitation$/ });
  await expect(trace.getByRole('heading', { name: /^What was said/ })).toBeVisible();
  await expect(trace.getByRole('heading', { name: /^How it is linked/ })).toBeVisible();
  await expect(trace.getByRole('heading', { name: 'Who can see it' })).toBeVisible();
  await expect(trace).toContainText('signature checked against their key');
  await expect(trace).toContainText('You hold a copy');
  await page.keyboard.press('Escape');
  await expect(trace).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test('the trace follows what the member does', async ({ page }) => {
  await page.goto('/?hold');
  await page.getByRole('button', { name: 'Fund with 20 credits' }).click();
  await expect(page.getByText('You have put in 20 credits.')).toBeVisible();
  await page.getByRole('button', { name: /^20 credits|70 credits/ }).click();
  const credits = page.getByRole('dialog', { name: 'Your credits' });
  await expect(credits.getByRole('table')).toContainText('backing');
  await expect(credits).toContainText('You hold 70 and may go 50 below zero.');
  await expect(credits).toContainText('Every account in the cohort added together comes to 0.');
  await credits.getByRole('button', { name: 'Close' }).click();
  await expect(credits).toHaveCount(0);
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
  await expect(cycle).toContainText('Day 34');
  await expect(cycle).toContainText('Day 35', { timeout: 30_000 });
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
