// Scenarios for the futures lab. Each one is a reproducible starting world and a
// question. They can be opened by link (/economy/futures?scenario=winter-round),
// which is how future podcast chapters and listening sessions will reach them.

import type { World, Policy } from './types.ts';
import { generateWorld } from './world/generate.ts';
import { applyAction } from './engine.ts';

export interface Scenario {
  id: string;
  title: string;
  when: string;
  question: string;
  setup: string;
  seed: number;
  startWeek: number;
  horizon: number;
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'winter-round',
    title: 'The winter round',
    when: 'End of November, round 3',
    question:
      'The farm is sending a third of what it did in October, the Montavilla kitchen is running short of cash, the Kenton duplex has a few weeks of heating money left, and a second HAUS house is waiting for its paperwork. The fund cannot pay for all of it. What do you fund, and what do you keep?',
    setup:
      'Seed 2018, eight weeks after the start, before the visitor arrives. The same world every time you open it.',
    seed: 2018,
    startWeek: 8,
    horizon: 16,
  },
];

const cache = new Map<string, World>();

export function scenarioWorld(id: string): World | null {
  const s = SCENARIOS.find((x) => x.id === id);
  if (!s) return null;
  const hit = cache.get(id);
  if (hit) return hit;
  let w = generateWorld(s.seed);
  for (let i = 0; i < s.startWeek; i++) w = applyAction(w, { type: 'advance-week' });
  cache.set(id, w);
  return w;
}

/** Institutions you can switch off to see what each one contributes. */
export const EXPERIMENTS: Array<{ id: string; label: string; policy: Partial<Policy>; what: string }> = [
  {
    id: 'no-store',
    label: 'Without the Storehouse',
    policy: { storehouse: false },
    what: 'No pooling and no buying together. Growers can only give to a kitchen close enough to carry it to; kitchens buy their own food at full price.',
  },
  {
    id: 'no-fund',
    label: 'Without the Cooperation Fund',
    policy: { fund: false },
    what: 'No dues, no allocation rounds, no pledge matching. Places rely on their host organizations, their own income and individual pledges.',
  },
  {
    id: 'no-credits',
    label: 'Without Community Credits',
    policy: { credits: false },
    what: 'Hours are still given, but nothing records them. Time swaps happen only as gifts or for dollars; places offer no extras.',
  },
];
