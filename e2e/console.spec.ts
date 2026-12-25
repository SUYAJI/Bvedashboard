// The Console: one line of time over every area, and what the city loses when a part is taken away.
import { expect, test } from './test.ts';

test('the line of time moves the city and its figures', async ({ page }) => {
  await page.goto('/console?hold');
  const line = page.getByRole('slider', { name: 'Day of the cycle' });
  // The first wait is for the engine to start and run the cycle to its end.
  await expect(line).toHaveValue('90', { timeout: 30_000 });
  const hours = page.locator('.co-figures div', { hasText: 'Hours given' }).locator('dd');
  const atTheEnd = Number((await hours.innerText()).replace(/\D/g, ''));

  await line.fill('20');
  await expect(page.locator('.co-when')).toContainText('Day 20');
  expect(Number((await hours.innerText()).replace(/\D/g, ''))).toBeLessThan(atTheEnd);

  // The day is kept from one area to the next.
  await page.getByRole('navigation', { name: 'Console' }).getByRole('link', { name: 'Academy' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Orchestrator Academy' })).toBeVisible();
  await expect(page.locator('.co-when')).toContainText('Day 20');
});

test('without the Storehouse there are fewer meals, and putting it back returns them', async ({ page }) => {
  await page.goto('/console/economics?hold');
  const meals = page.locator('.co-figures div').first();
  await expect(meals).toContainText('Meals by day 90', { timeout: 30_000 });
  const before = await meals.locator('dd').innerText();

  const storehouse = page.getByRole('switch', { name: /The Storehouse/ });
  await storehouse.click();
  await expect(meals).toContainText('fewer meals');
  await expect(meals.locator('dd')).not.toHaveText(before);

  await storehouse.click();
  await expect(meals.locator('dd')).toHaveText(before);
});

test.describe('with motion', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } });

  test('it opens on day 1 and plays the cycle by itself', async ({ page }) => {
    await page.goto('/console');
    const when = page.locator('.co-when');
    await expect(when).toContainText(/Day [1-9]\D/, { timeout: 30_000 });
    await expect(when).toContainText(/Day [1-9]\d/, { timeout: 30_000 });
  });
});
