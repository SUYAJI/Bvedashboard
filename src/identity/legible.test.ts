import { describe, expect, it } from 'vitest';
import { behind, contrast, toneFor, veiled, veilFor, type Tones } from './legible.ts';

/** A photograph made of one grey per row. */
const rows = (...greys: number[]): Tones => ({
  width: 4,
  height: greys.length,
  rgba: greys.flatMap((grey) => Array.from({ length: 4 }, () => [grey, grey, grey, 255]).flat()),
});
const grey = (value: number) => [value, value, value] as const;
const window = { left: 0, top: 0, width: 400, height: 400 };

describe('words on a photograph', () => {
  it('can be read in either tone on any grey, with a veil no stronger than it has to be', () => {
    for (let value = 0; value <= 255; value += 5) {
      for (const [tone, text] of [
        ['white', grey(255)],
        ['ink', [21, 22, 28] as const],
      ] as const) {
        const veil = veilFor(grey(value), tone);
        expect(contrast(veiled(grey(value), tone, veil), text)).toBeGreaterThanOrEqual(4.5);
        if (veil > 0) expect(contrast(veiled(grey(value), tone, veil - 0.01), text)).toBeLessThan(5.7);
      }
    }
  });

  it('are ink on a pale sky and white on dark trees, with no veil on either', () => {
    const sky = { darkest: grey(190), lightest: grey(225) };
    const trees = { darkest: grey(20), lightest: grey(90) };
    expect(toneFor(sky)).toBe('ink');
    expect(veilFor(sky.darkest, 'ink')).toBe(0);
    expect(toneFor(trees)).toBe('white');
    expect(veilFor(trees.lightest, 'white')).toBe(0);
  });

  it('are judged only by the part of the photograph behind them', () => {
    const skyOverTrees = rows(220, 220, 30, 30);
    const middle = { x: 0.5, y: 0.5 };
    const upper = behind(skyOverTrees, window, middle, { left: 20, top: 20, width: 200, height: 100 });
    const lower = behind(skyOverTrees, window, middle, { left: 20, top: 250, width: 200, height: 100 });
    const across = behind(skyOverTrees, window, middle, { left: 20, top: 150, width: 200, height: 100 });
    expect([upper.darkest, upper.lightest]).toEqual([grey(220), grey(220)]);
    expect([lower.darkest, lower.lightest]).toEqual([grey(30), grey(30)]);
    expect([across.darkest, across.lightest]).toEqual([grey(30), grey(220)]);
  });

  it('follow the crop when the window is wider than the photograph', () => {
    const paleTop = rows(250, 60, 60, 60, 60, 60, 60, 60, 60, 60);
    const words = { left: 0, top: 0, width: 100, height: 10 };
    const kept = { x: 0.5, y: 0.4 };
    expect(behind(paleTop, { ...window, width: 100, height: 250 }, kept, words).lightest).toEqual(grey(250));
    expect(behind(paleTop, { ...window, width: 100, height: 100 }, kept, words).lightest).toEqual(grey(60));
    const top = { x: 0.5, y: 0 };
    expect(behind(paleTop, { ...window, width: 100, height: 100 }, top, words).lightest).toEqual(grey(250));
  });
});
