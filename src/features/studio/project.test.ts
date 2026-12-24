import { describe, expect, it } from 'vitest';
import { SHOW } from './episode.ts';
import { canBack, PROJECT, raisedAt, TIERS } from './project.ts';

describe('tonight’s project', () => {
  it('starts where the fund stood and only ever grows during the session', () => {
    expect(raisedAt(0, 0)).toBe(PROJECT.start);
    let last = 0;
    for (let t = 0; t <= SHOW.length + 60; t += 1) {
      const now = raisedAt(t, 0);
      expect(now).toBeGreaterThanOrEqual(last);
      last = now;
    }
    expect(raisedAt(SHOW.length + 60, 0)).toBe(raisedAt(SHOW.length, 0));
  });

  it('adds what the member gives and never passes the goal', () => {
    expect(raisedAt(0, 60)).toBe(PROJECT.start + 60);
    expect(raisedAt(SHOW.length, 5000)).toBe(PROJECT.goal);
  });

  it('only offers a tier the member can afford', () => {
    expect(canBack(19, 'patron')).toBe(false);
    expect(canBack(20, 'patron')).toBe(true);
    expect(canBack(148, 'investor')).toBe(true);
    expect(TIERS.map((t) => t.credits)).toEqual([...TIERS.map((t) => t.credits)].sort((a, b) => a - b));
  });
});
