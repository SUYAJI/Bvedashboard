// The rules of the Cooperation Builder. Eight people of the member's own pod each hold one thing
// and need another, and what each one needs is held by exactly one of the others. Someone who has
// been helped goes on to help, so a few introductions are enough to start the rest.
import type { View } from '../../../show/live.ts';

type Pod = View['me']['pod'];

export interface Neighbor {
  id: string;
  name: string;
  first: string;
  hue: number;
  /** What they can do for someone, in words that follow "can do". */
  can: string;
  needs: string;
}

/** How many of the pod take part. */
const AROUND = 8;
/** How many introductions the member makes before stepping back. */
export const ENOUGH = 3;

/** The engine's names for skills, as somebody would ask for them. */
const WORDS: Record<string, string> = {
  bikes: 'bike repair',
  data: 'spreadsheets',
  web: 'a website',
  legal: 'legal work',
  teaching: 'tutoring',
  photography: 'photos',
};
/** Skills that are not something a neighbor asks for by name. */
const UNASKED = new Set(['produce', 'kitchen', 'tech', 'care', 'building', 'framing', 'cycling']);
const wordFor = (skill: string) => WORDS[skill] ?? skill.replaceAll('-', ' ');

/** Eight of the pod, each with a thing of their own that no one else at the table has. */
export function gather(pod: Pod): Neighbor[] {
  const taken = new Set<string>();
  const around: Array<Omit<Neighbor, 'needs'>> = [];
  for (const { id, name, first, hue, holds } of pod) {
    const skill = holds.find((s) => !taken.has(s) && !UNASKED.has(s));
    if (!skill || around.length === AROUND) continue;
    taken.add(skill);
    around.push({ id, name, first, hue, can: wordFor(skill) });
  }
  return around.map((person, i) => ({ ...person, needs: around[helperOf(i, around.length)].can }));
}

/** Who can help the person at this place, and who that person can help. Three along, all the way round. */
const STEP = 3;
const helperOf = (i: number, of: number) => (i - STEP + of) % of;
const helpedBy = (i: number, of: number) => (i + STEP) % of;

export type Introduction = readonly [helper: string, helped: string];

export const canHelp = (people: readonly Neighbor[], helper: string, helped: string): boolean => {
  const i = people.findIndex((p) => p.id === helper);
  return i >= 0 && people[helpedBy(i, people.length)].id === helped;
};

/**
 * What the pod goes on to do without the member: everyone who was helped finds the person they can
 * help, and so on until nobody is left waiting.
 */
export function carryOn(people: readonly Neighbor[], made: readonly Introduction[]): Introduction[] {
  const helping = new Set(made.map(([helper]) => helper));
  const waiting = made.map(([, helped]) => helped);
  const rest: Introduction[] = [];
  for (let id = waiting.shift(); id !== undefined; id = waiting.shift()) {
    if (helping.has(id)) continue;
    helping.add(id);
    const i = people.findIndex((p) => p.id === id);
    const next = people[helpedBy(i, people.length)].id;
    rest.push([id, next]);
    waiting.push(next);
  }
  return rest;
}
