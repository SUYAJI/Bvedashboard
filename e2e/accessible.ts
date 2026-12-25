// The automated WCAG 2.2 AA checks, the same for every screen.
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

const RULES = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** Settles when everything on the page that comes in with a movement has come in. */
const arrived = (page: Page) =>
  page.evaluate(async () => {
    const ending = document
      .getAnimations()
      .filter((animation) => Number.isFinite(animation.effect?.getComputedTiming().endTime));
    await Promise.allSettled(ending.map((animation) => animation.finished));
  });

/**
 * What the checks find, as "rule: element", on the whole page or within one part of it. The checker
 * does not see the photograph under words laid straight on it, only the colour of the page further
 * down, so the contrast of those is left to readable.ts, which compares the pixels.
 */
export async function inaccessible(page: Page, within?: string): Promise<string[]> {
  await arrived(page);
  const axe = new AxeBuilder({ page }).withTags(RULES);
  if (within) axe.include(within);
  const { violations } = await axe.analyze();
  const found = violations.flatMap((v) => v.nodes.map((n) => ({ rule: v.id, target: n.target.join(' ') })));
  const onPhoto = new Set(
    await page.evaluate(
      (targets) => targets.filter((target) => document.querySelector(target)?.closest('.cc-on-photo')),
      found.filter(({ rule }) => rule === 'color-contrast').map(({ target }) => target),
    ),
  );
  return found
    .filter(({ rule, target }) => rule !== 'color-contrast' || !onPhoto.has(target))
    .map(({ rule, target }) => `${rule}: ${target}`);
}
