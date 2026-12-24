import { describe, expect, it } from 'vitest';
import { daypart, GREETING } from './daylight.ts';

describe('the time of day', () => {
  it('covers every hour with one of three parts', () => {
    const parts = Array.from({ length: 24 }, (_, hour) => daypart(hour));
    expect(parts.slice(5, 12).every((p) => p === 'morning')).toBe(true);
    expect(parts.slice(12, 18).every((p) => p === 'afternoon')).toBe(true);
    expect([...parts.slice(18), ...parts.slice(0, 5)].every((p) => p === 'evening')).toBe(true);
    expect(Object.keys(GREETING).sort()).toEqual([...new Set(parts)].sort());
  });
});
