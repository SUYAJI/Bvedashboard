// Text over photographs and glass, which axe cannot judge. Each screen is photographed with its text
// made transparent, and every line of text is compared with the pixels that were behind it.
import type { Page } from '@playwright/test';
import { expect, test } from './test.ts';

interface Line {
  text: string;
  colour: [number, number, number];
  needs: number;
  box: { x: number; y: number; width: number; height: number };
}

/** Every line of text in the window that a person can see, with its colour and the contrast it needs. */
const readLines = () => {
  const lines: Line[] = [];
  const walk = document.createTreeWalker(document.querySelector('#root')!, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    const el = node.parentElement!;
    const text = node.textContent!.trim();
    if (!text || el.closest(':disabled, .cc-sr, [hidden]')) continue;
    const style = getComputedStyle(el);
    const [r, g, b] = style.color.match(/[\d.]+/g)!.map(Number);
    const size = parseFloat(style.fontSize);
    const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
    // What can be seen of it: its own box, cut by every panel it scrolls or is clipped in.
    const seen = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    for (let up: Element | null = el; up; up = up.parentElement) {
      if (up !== el && getComputedStyle(up).overflow === 'visible') continue;
      const edge = up.getBoundingClientRect();
      seen.left = Math.max(seen.left, edge.left);
      seen.top = Math.max(seen.top, edge.top);
      seen.right = Math.min(seen.right, edge.right);
      seen.bottom = Math.min(seen.bottom, edge.bottom);
    }
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const rect of range.getClientRects()) {
      const x = Math.max(rect.left, seen.left);
      const y = Math.max(rect.top, seen.top);
      const width = Math.min(rect.right, seen.right) - x;
      const height = Math.min(rect.bottom, seen.bottom) - y;
      if (width < 4 || height < 8) continue;
      // Text scrolled out of a panel, or under another one, is not on the screen.
      if (!document.elementsFromPoint(x + width / 2, y + height / 2).includes(el)) continue;
      lines.push({ text, colour: [r, g, b], needs: large ? 3 : 4.5, box: { x, y, width, height } });
    }
  }
  return lines;
};

/** The lines whose contrast falls short over more than a tenth of what is behind them. */
const judge = async ({ lines, png }: { lines: Line[]; png: string }) => {
  const picture = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
  const canvas = new OffscreenCanvas(picture.width, picture.height);
  const context = canvas.getContext('2d')!;
  context.drawImage(picture, 0, 0);
  const linear = (c: number) => (c <= 10.31 ? c / 3294.6 : ((c / 255 + 0.055) / 1.055) ** 2.4);
  const light = (r: number, g: number, b: number) =>
    0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b) + 0.05;
  return lines.flatMap(({ text, colour, needs, box }) => {
    const { data } = context.getImageData(box.x, box.y, Math.ceil(box.width), Math.ceil(box.height));
    const own = light(...colour);
    const ratios: number[] = [];
    for (let i = 0; i < data.length; i += 4) {
      const other = light(data[i], data[i + 1], data[i + 2]);
      ratios.push(Math.max(own, other) / Math.min(own, other));
    }
    const worst = ratios.sort((a, b) => a - b)[Math.floor(ratios.length / 10)];
    return worst < needs ? [`${worst.toFixed(2)} of ${needs}: ${text.slice(0, 48)}`] : [];
  });
};

async function unreadable(page: Page) {
  const lines = await page.evaluate(readLines);
  expect(lines.length).toBeGreaterThan(5);
  const veil = await page.addStyleTag({
    content:
      '*, ::placeholder { color: transparent !important; transition: none !important; } svg { opacity: 0 !important; }',
  });
  const png = (await page.screenshot()).toString('base64');
  await veil.evaluate((style: HTMLStyleElement) => style.remove());
  return page.evaluate(judge, { lines, png });
}

const HOURS = { morning: 9, afternoon: 14, evening: 20 };

for (const [part, hour] of Object.entries(HOURS)) {
  for (const path of ['/', '/learn', '/learn/orchestrator', '/learn/bioregional-design', '/blue', '/me']) {
    test(`${path} can be read over the ${part} photograph`, async ({ page }) => {
      await page.clock.setFixedTime(new Date(2026, 11, 24, hour, 30));
      await page.goto(`${path}?hold`);
      // Words laid straight on the photograph have measured it. A series page has none: its title is on its cover.
      if (!/^\/learn\/./.test(path)) await expect(page.locator('.cc-on-photo[data-tone]')).toHaveCount(1);
      // Judged once the engine has answered, so the words are the ones a visitor reads.
      await expect(page.locator('html[data-world="ready"]')).toHaveCount(1);
      if (path === '/') await expect(page.getByRole('button', { name: 'Why me?' })).toBeVisible();
      for (const down of [0, 90, 100_000]) {
        await page.evaluate((y) => window.scrollTo(0, y), down);
        await page.waitForTimeout(200);
        expect(await unreadable(page), `scrolled to ${down}`).toEqual([]);
      }
    });
  }

  test.describe('the first visit', () => {
    test.use({ booted: false });

    test(`the first question can be read over the ${part} photograph`, async ({ page }) => {
      // With the clock stopped nothing moves on by itself.
      const now = new Date(2026, 11, 24, hour, 30);
      await page.clock.install({ time: now });
      await page.clock.pauseAt(now.getTime() + 1000);
      await page.goto('/');
      await expect(page.locator('.boot .cc-on-photo[data-tone]')).toHaveCount(1);
      // With motion reduced the sequence is over at once, and Blue is asking the first question.
      await expect(page.getByRole('heading', { name: 'What do you have?' })).toBeVisible();
      await page.waitForTimeout(600);
      expect(await unreadable(page)).toEqual([]);
    });
  });
}
