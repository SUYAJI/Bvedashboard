// Neighbourhood adjacency distances.

import type { World, Id } from './types.ts';

const cache = new WeakMap<object, Map<string, number>>();

/** Steps between two neighbourhoods on the adjacency graph (0 = same). */
export function hops(w: World, a: Id, b: Id): number {
  if (a === b) return 0;
  let m = cache.get(w.neighborhoods);
  if (!m) {
    m = new Map();
    cache.set(w.neighborhoods, m);
  }
  const key = a < b ? `${a}|${b}` : `${b}|${a}`;
  const hit = m.get(key);
  if (hit !== undefined) return hit;
  const seen = new Set([a]);
  let frontier = [a];
  let d = 0;
  while (frontier.length) {
    d++;
    const next: Id[] = [];
    for (const id of frontier) {
      for (const nb of w.neighborhoods.find((n) => n.id === id)?.adjacent ?? []) {
        if (nb === b) {
          m.set(key, d);
          return d;
        }
        if (!seen.has(nb)) {
          seen.add(nb);
          next.push(nb);
        }
      }
    }
    frontier = next;
  }
  m.set(key, 9);
  return 9;
}
