// The table's hand logic, kept free of React so scripts/roundcheck.ts can test it:
// how a deal moves chips, which lines a Run uses, and what that run is called.
import type { Lines } from '../sim/drafts.ts';

export const CHIP = 10;

export const total = (l: Lines) => Object.values(l).reduce((a, b) => a + b, 0);

/** A stable key for a set of lines: zero lines dropped, ids sorted. */
export const linesKey = (l: Lines) =>
  Object.entries(l)
    .filter(([, v]) => v > 0)
    .sort()
    .map(([a, b]) => `${a}:${b}`)
    .join(',');

export const sameLines = (a: Lines, b: Lines) => linesKey(a) === linesKey(b);

/**
 * One tick of a deal: first take back what is over the target, then pour what is
 * missing, up to three chips a line. Returns null once the table matches the target.
 */
export function dealStep(
  lines: Lines,
  target: Lines,
  ids: string[],
): { next: Lines; back: string[]; poured: string[] } | null {
  const next = { ...lines };
  const back: string[] = [];
  const poured: string[] = [];
  for (const id of ids) {
    const have = next[id] ?? 0,
      want = target[id] ?? 0;
    if (have > want) {
      next[id] = have - CHIP * Math.min(3, (have - want) / CHIP);
      back.push(id);
    }
  }
  if (!back.length)
    for (const id of ids) {
      const have = next[id] ?? 0,
        want = target[id] ?? 0;
      if (have < want) {
        next[id] = have + CHIP * Math.min(3, (want - have) / CHIP);
        poured.push(id);
      }
    }
  return back.length || poured.length ? { next, back, poured } : null;
}

/** The lines a Run uses: a deal still in flight is completed first, so a run never captures a half-dealt table. */
export function linesForRun(table: Lines, dealing: Lines | null): Lines {
  return dealing ? { ...dealing } : table;
}

/** A run carries a hand's name only when its lines are exactly that hand's lines; anything else is "Your draft". */
export function runLabel(lines: Lines, hand: { lines: Lines; label: string } | null): string {
  if (hand && sameLines(lines, hand.lines)) return hand.label;
  return total(lines) === 0 ? 'Nothing allotted' : 'Your draft';
}
