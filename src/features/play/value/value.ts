// The rules of Value Distribution, from the first prototype's game of the same name: a $10,000
// surplus, four parts of the place it can go to, and a floor each of them needs. It is poured in
// twenty shares, and the split only stands once enough of the pod has signed it.
import type { View } from '../../../show/live.ts';

export const SURPLUS = 10_000;
export const SHARES = 20;
export const SHARE = SURPLUS / SHARES;

export const PART_IDS = ['workers', 'community', 'regeneration', 'reinvestment'] as const;
export type PartId = (typeof PART_IDS)[number];

interface Part {
  name: string;
  /** Shares it needs to get through next season. */
  floor: number;
  /** What a dollar here turns into. */
  per: number;
  unit: string;
  tone: string;
  /** What someone who cares about it says when it only just gets by. */
  says: string;
}

export const PARTS: Record<PartId, Part> = {
  workers: {
    name: 'Workers',
    floor: 4,
    per: 25,
    unit: 'paid hours',
    tone: '#4f8fe0',
    says: 'We skipped two paychecks in March.',
  },
  community: {
    name: 'Community fund',
    floor: 3,
    per: 125,
    unit: 'shared tools',
    tone: '#a86bd0',
    says: 'The fund is what fixed the van.',
  },
  regeneration: {
    name: 'Regeneration',
    floor: 3,
    per: 50,
    unit: 'garden beds',
    tone: '#3fa650',
    says: 'The beds are why people walk in.',
  },
  reinvestment: {
    name: 'Reinvestment',
    floor: 2,
    per: 500,
    unit: 'more dinners',
    tone: '#e8923a',
    says: 'So we open with nothing in May?',
  },
};

export type Split = Record<PartId, number>;

export const EMPTY: Split = { workers: 0, community: 0, regeneration: 0, reinvestment: 0 };
/** The way the 2025 console showed it usually going: half to growth, and what is left to the rest. */
export const USUAL: Split = { workers: 7, community: 2, regeneration: 1, reinvestment: 10 };

export const left = (split: Split) => SHARES - PART_IDS.reduce((sum, id) => sum + split[id], 0);

/** Pour one share in, or take one back. Nothing is poured twice, and nothing goes below empty. */
export function pour(split: Split, id: PartId, by: 1 | -1): Split {
  if (by === 1 && left(split) === 0) return split;
  if (by === -1 && split[id] === 0) return split;
  return { ...split, [id]: split[id] + by };
}

export const short = (split: Split): PartId[] => PART_IDS.filter((id) => split[id] < PARTS[id].floor);

/** What each part turns its share into. */
export const becomes = (split: Split) =>
  PART_IDS.map((id) => ({
    id,
    count: Math.round((split[id] * SHARE) / PARTS[id].per),
    unit: PARTS[id].unit,
  }));

type Member = Pick<View['me']['pod'][number], 'id' | 'first' | 'holds'>;

const CARES: Array<[PartId, string[]]> = [
  ['workers', ['carpentry', 'building', 'bikes', 'repair', 'electrical', 'plumbing', 'labor']],
  ['regeneration', ['gardening', 'produce', 'plants', 'outdoors']],
  ['reinvestment', ['legal', 'finance', 'accounting', 'data', 'web', 'tech']],
];

/** The part of the place someone in the pod looks out for, from what they do there. */
const careOf = ({ holds }: Pick<Member, 'holds'>): PartId => {
  for (const skill of holds) {
    const care = CARES.find(([, skills]) => skills.includes(skill));
    if (care) return care[0];
  }
  return 'community';
};

export interface Vote {
  id: string;
  first: string;
  yes: boolean;
  says?: string;
}

/** Half of everything in one place is too much for anyone who is not standing in it. */
const TOO_MUCH = SHARES / 2;
/** Two thirds of the twelve. The member's own signature is one of them. */
export const NEEDED = 8;

/** Someone signs when the part they look out for gets more than its floor, and nothing takes half. */
export function votes(split: Split, pod: readonly Member[]): Vote[] {
  const greedy = PART_IDS.find((id) => split[id] >= TOO_MUCH);
  return pod.map(({ id, first, holds }) => {
    const care = careOf({ holds });
    if (split[care] <= PARTS[care].floor) return { id, first, yes: false, says: PARTS[care].says };
    if (greedy && greedy !== care) return { id, first, yes: false, says: 'Half of it in one place?' };
    return { id, first, yes: true };
  });
}

export const signed = (cast: readonly Vote[]) => 1 + cast.filter((vote) => vote.yes).length;
