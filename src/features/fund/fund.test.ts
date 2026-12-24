import { describe, expect, it } from 'vitest';
import { BUCKET, funders, raised, room } from './fund.ts';

describe('the bucket', () => {
  it('starts where the group left it and only grows while a session is live', () => {
    expect(raised(0)).toBe(BUCKET.start);
    let last = 0;
    for (let t = 0; t <= 300; t += 1) {
      expect(raised(0, t)).toBeGreaterThanOrEqual(last);
      last = raised(0, t);
    }
    expect(raised(0, 300)).toBe(raised(0, BUCKET.roomStep.until));
  });

  it('adds what the member gives, counts them once, and never passes the target', () => {
    expect(raised(60)).toBe(BUCKET.start + 60);
    expect(funders(0)).toBe(BUCKET.funders);
    expect(funders(10)).toBe(BUCKET.funders + 1);
    expect(funders(70)).toBe(BUCKET.funders + 1);
    expect(raised(5000, 240)).toBe(BUCKET.goal);
  });

  it('never lets the member give more than they have or more than is needed', () => {
    expect(room(148, 0)).toBe(148);
    expect(room(5, 0)).toBe(5);
    expect(room(5000, 0)).toBe(BUCKET.goal - BUCKET.start);
    expect(room(148, BUCKET.goal)).toBe(0);
  });
});
