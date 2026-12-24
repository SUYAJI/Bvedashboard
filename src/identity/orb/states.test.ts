import { describe, expect, it } from 'vitest';
import { voiceLevel } from './BlueOrb.ts';
import { PALETTES, STATES } from './states.ts';

describe('the orb data', () => {
  it('keeps every tone inside the 0 to 1 range the shader expects', () => {
    for (const tones of Object.values(PALETTES))
      for (const tone of Object.values(tones))
        for (const channel of tone) expect(channel >= 0 && channel <= 1).toBe(true);
  });

  it('only lets the speaking state pulse with a voice', () => {
    expect(
      Object.entries(STATES)
        .filter(([, s]) => s.voice > 0)
        .map(([id]) => id),
    ).toEqual(['speaking']);
  });

  it('gives a voice level that rests at times and never leaves 0 to 1', () => {
    const levels = Array.from({ length: 400 }, (_, i) => voiceLevel(i * 0.05));
    expect(Math.min(...levels)).toBe(0);
    expect(Math.max(...levels)).toBeLessThanOrEqual(1);
    expect(Math.max(...levels)).toBeGreaterThan(0.5);
  });
});
