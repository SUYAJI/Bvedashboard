// What a visitor does on their way through: arrive, answer Blue, use the live picture, ask Blue
// something, take part in the session, and finish a lesson.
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

test('answering Blue signs the offer and is remembered', async ({ page }) => {
  await page.goto('/');
  const blue = page.getByRole('region', { name: 'Blue' });
  await expect(blue).toContainText('3 waiting for you');
  await blue.getByRole('button', { name: 'Offer Saturday' }).click();
  await expect(blue).toContainText('Signed by you and Imani');
  await expect(blue).toContainText('2 waiting for you');
  await page.reload();
  await expect(blue).toContainText('2 waiting for you');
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
  await expect(page.getByRole('log')).toContainText('Local circulation is at');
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
