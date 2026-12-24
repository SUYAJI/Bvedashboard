// The test every spec uses: a visitor who has already seen the boot sequence, on a page that fails
// the test if it logs an error.
import { test as base, expect } from '@playwright/test';

export const test = base.extend<{ booted: boolean }>({
  booted: [true, { option: true }],
  page: async ({ page, booted }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    if (booted) await page.addInitScript(() => sessionStorage.setItem('bluevoice.booted', '1'));
    await use(page);
    expect(errors, 'errors logged by the page').toEqual([]);
  },
});

export { expect };
