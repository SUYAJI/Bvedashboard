import { describe, expect, it } from 'vitest';
import { ASPECT, onPhoto, placePhoto, spotOf } from './city.ts';

const PODS = ['st-johns', 'kenton', 'cully', 'alberta', 'hollywood', 'montavilla', 'buckman']
  .concat(['foster-powell', 'lents', 'sellwood', 'downtown', 'nw'])
  .map((hood) => `pod-${hood}`);

describe('the city', () => {
  it('has every pod where it really is', () => {
    const at = Object.fromEntries(PODS.map((id) => [id, onPhoto(id)]));
    expect(new Set(PODS.map((id) => `${at[id].u} ${at[id].v}`)).size).toBe(12);
    // St. Johns is the furthest north and west, Lents the furthest east, Sellwood the furthest south.
    for (const id of PODS) {
      expect(at[id].u).toBeGreaterThanOrEqual(at['pod-st-johns'].u);
      expect(at[id].v).toBeGreaterThanOrEqual(at['pod-st-johns'].v);
      expect(at[id].u).toBeLessThanOrEqual(at['pod-lents'].u);
      expect(at[id].v).toBeLessThanOrEqual(at['pod-sellwood'].v);
    }
  });

  it('keeps every pod in the field, whatever shape the page is', () => {
    for (const [width, height, left, top, right, bottom] of [
      [930, 670, 470, 182, 40, 48],
      [1100, 700, 470, 182, 40, 48],
      [1090, 670, 470, 182, 40, 48],
      [1620, 700, 470, 182, 40, 48],
      [788, 660, 16, 320, 16, 560],
      [358, 470, 16, 330, 16, 590],
    ]) {
      const photo = placePhoto({ width, height }, { left, top, right, bottom });
      for (const id of PODS) {
        const { x, y } = spotOf(id, photo);
        expect(x).toBeGreaterThan(20);
        expect(x).toBeLessThan(width - 20);
        expect(y).toBeGreaterThan(20);
        expect(y).toBeLessThan(height - 20);
      }
      if (!photo.short.sides) {
        expect(photo.left).toBeLessThanOrEqual(-left + 0.5);
        expect(photo.left + photo.width).toBeGreaterThanOrEqual(width + right - 0.5);
      }
      if (!photo.short.ends) {
        expect(photo.top).toBeLessThanOrEqual(-top + 0.5);
        expect(photo.top + photo.width / ASPECT).toBeGreaterThanOrEqual(height + bottom - 0.5);
      }
    }
  });
});
