import { describe, expect, it } from 'vitest';
import { constellation, roomFor, threadPath } from './constellation.ts';

const people = (n: number, name: string) => Array.from({ length: n }, (_, i) => ({ id: `${name}${i}` }));

describe('where everyone stands', () => {
  for (const [width, height] of [
    [358, 590],
    [788, 640],
    [940, 690],
  ])
    for (const [near, far] of [
      [11, 8],
      [11, 22],
      [14, 0],
      [1, 1],
    ])
      it(`keeps ${near} near and ${far} far apart and inside ${width} by ${height}`, () => {
        const inner = people(near, 'n');
        const outer = people(far, 'f').map((p, i) => ({ ...p, via: `n${i % near}` }));
        const placed = constellation(inner, outer, { width, height });
        const stars = [...placed.near, ...placed.far];
        expect(new Set(stars.map((s) => s.id)).size).toBe(near + far);
        const room = roomFor({ width, height }).far;
        for (const star of stars) {
          expect(star.x).toBeGreaterThanOrEqual(room - 0.01);
          expect(star.x).toBeLessThanOrEqual(width - room + 0.01);
          expect(star.y).toBeGreaterThanOrEqual(room - 0.01);
          expect(star.y).toBeLessThanOrEqual(height - room + 0.01);
        }
        // Nobody close to the member stands on anybody's name.
        for (const [i, a] of placed.near.entries())
          for (const b of placed.near.slice(i + 1))
            expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(roomFor({ width, height }).near * 1.7);
        // Two discs of the outer ring never sit on one another.
        for (const [i, a] of placed.far.entries())
          for (const b of placed.far.slice(i + 1))
            expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(24);
      });

  it('stands somebody further along next to whoever passed the question on', () => {
    const placed = constellation(
      people(4, 'n'),
      [
        { id: 'a', via: 'n0' },
        { id: 'b', via: 'a' },
      ],
      { width: 900, height: 700 },
    );
    const [a, b] = placed.far;
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(400);
  });

  it('draws the same thread for the same two people', () => {
    expect(threadPath({ x: 0, y: 0 }, { x: 100, y: 0 })).toBe('M0.0 0.0Q50.0 12.0 100.0 0.0');
  });
});
