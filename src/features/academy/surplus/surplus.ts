// The rules of "Split a surplus", kept from the first prototype's Value Distribution game: a
// $10,000 surplus, four groups, each with a floor it must get before anyone gets more. Here the
// split is made in twenty shares of 5%, and it only stands once the pod has signed it.
import type { PersonId } from '../../../show/people.ts';

export const SURPLUS = 10_000;
export const SHARES = 20;
export const SHARE_VALUE = SURPLUS / SHARES;

export interface Group {
  id: 'workers' | 'community' | 'regeneration' | 'reinvestment';
  name: string;
  /** Shares this group gets before any are handed out. */
  floor: number;
  /** What a dollar here turns into. */
  per: number;
  unit: string;
}

export const GROUPS: Group[] = [
  { id: 'workers', name: 'Workers', floor: 4, per: 25, unit: 'paid hours kept' },
  { id: 'community', name: 'Community fund', floor: 3, per: 125, unit: 'shared tools bought' },
  { id: 'regeneration', name: 'Regeneration', floor: 3, per: 50, unit: 'garden beds rebuilt' },
  { id: 'reinvestment', name: 'Reinvestment', floor: 2, per: 500, unit: 'more dinners funded' },
];

export type Allocation = Record<Group['id'], number>;

export const floors = (): Allocation => Object.fromEntries(GROUPS.map((g) => [g.id, g.floor])) as Allocation;

export const placed = (a: Allocation) => GROUPS.reduce((sum, g) => sum + a[g.id], 0);
export const remaining = (a: Allocation) => SHARES - placed(a);

/** Add or take back one share. A group never drops below its floor, and no share is spent twice. */
export function move(a: Allocation, id: Group['id'], by: 1 | -1): Allocation {
  const group = GROUPS.find((g) => g.id === id)!;
  const next = a[id] + by;
  if (next < group.floor || (by === 1 && remaining(a) === 0)) return a;
  return { ...a, [id]: next };
}

export const dollars = (a: Allocation, id: Group['id']) => a[id] * SHARE_VALUE;

export function outcome(a: Allocation) {
  return GROUPS.map((g) => ({
    ...g,
    dollars: dollars(a, g.id),
    count: Math.round(dollars(a, g.id) / g.per),
  }));
}

/** How the pod votes. Two members hold out when the split leaves their concern at its floor. */
export function votes(a: Allocation): Array<{ who: PersonId; yes: boolean; says?: string }> {
  return [
    { who: 'imani', yes: true },
    { who: 'dario', yes: a.workers > 4, says: 'Pay the people first.' },
    { who: 'hana', yes: true },
    { who: 'priya', yes: a.reinvestment > 2, says: 'Nothing for next season?' },
    { who: 'tomas', yes: true },
    { who: 'june', yes: true },
    { who: 'marcus', yes: true },
  ];
}

/** A proposal passes with five of the pod's eight, and the member's own signature is one of them. */
export const QUORUM = 5;
export const passes = (a: Allocation) => 1 + votes(a).filter((v) => v.yes).length >= QUORUM;
