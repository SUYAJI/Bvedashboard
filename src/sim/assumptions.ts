// Every number the model relies on lives here, with a plain-language description,
// so the application can show its own assumptions. These are proposed, exploratory
// values for a demonstration. They are not validated economics and are not
// reconstructions of anyone's historical formulas.

export interface Assumption {
  key: string;
  label: string;
  value: number;
  unit: string;
  why: string;
}

export const ASSUMPTIONS = {
  shadowHourValue: {
    key: 'shadowHourValue',
    label: 'Value of one contributed hour',
    value: 25,
    unit: '$ / hour',
    why: 'A nominal shadow price so that time, goods and money can be shown on one scale. It is not a wage and nobody is paid it.',
  },
  shadowItemValue: {
    key: 'shadowItemValue',
    label: 'Average value of one shared item',
    value: 18,
    unit: '$ / item',
    why: 'Tools, produce, instruments and materials vary a lot. One flat figure keeps the ledger simple and honest about its roughness.',
  },
  retentionTime: {
    key: 'retentionTime',
    label: 'Local retention: time and skill swaps',
    value: 1.0,
    unit: 'share',
    why: 'Hours given between neighbours stay entirely in the neighbourhood.',
  },
  retentionGift: {
    key: 'retentionGift',
    label: 'Local retention: shared items',
    value: 0.9,
    unit: 'share',
    why: 'Most of the value of a lent or gifted item stays local; a little leaks to replacement and transport.',
  },
  retentionLocalPurchase: {
    key: 'retentionLocalPurchase',
    label: 'Local retention: buying from a local business',
    value: 0.65,
    unit: 'share',
    why: 'Local businesses re-spend part of each dollar locally and part on outside suppliers. A commonly quoted ballpark, used here as an assumption rather than a measurement.',
  },
  retentionPledge: {
    key: 'retentionPledge',
    label: 'Local retention: money pledged to a project',
    value: 0.85,
    unit: 'share',
    why: 'Project budgets are mostly spent on local labour and materials, with some outside purchases.',
  },
  readyThreshold: {
    key: 'readyThreshold',
    label: 'Readiness needed for a project to start',
    value: 0.8,
    unit: 'share',
    why: 'A project begins operating once four fifths of what it asked for is committed. Below that it keeps organising.',
  },
  fundingWeight: {
    key: 'fundingWeight',
    label: 'Weight of funding in readiness',
    value: 0.25,
    unit: 'share',
    why: 'Readiness blends people, materials, space and money. Money counts for a quarter so that a project cannot be bought ready without people.',
  },
  spaceWeight: {
    key: 'spaceWeight',
    label: 'Weight of a secured space in readiness',
    value: 0.15,
    unit: 'share',
    why: 'Having somewhere to do the work matters, but it is one ingredient among several.',
  },
  momentumGain: {
    key: 'momentumGain',
    label: 'Momentum: how visibility rises with readiness',
    value: 0.35,
    unit: 'multiplier',
    why: 'Each week, simulated neighbours are more likely to join projects that are already moving. Participation attracts participation.',
  },
  baseJoinChance: {
    key: 'baseJoinChance',
    label: 'Weekly chance a free neighbour joins a well-matched project',
    value: 0.15,
    unit: 'probability',
    why: 'Keeps the world moving on its own at a gentle pace, so your choices show up against a living background rather than a frozen one.',
  },
  pledgeChance: {
    key: 'pledgeChance',
    label: 'Weekly chance that a neighbour pledges money to a project',
    value: 0.3,
    unit: 'probability',
    why: 'Scaled by how ready the project already is. Money follows visible progress, in small amounts, from people whose budgets allow it.',
  },
  newNeedChance: {
    key: 'newNeedChance',
    label: 'Weekly chance that a neighbourhood posts a new need',
    value: 0.5,
    unit: 'probability',
    why: 'Needs keep arriving. A community network is never finished.',
  },
  matchWeights: {
    key: 'matchWeights',
    label: 'Match scoring weights',
    value: 1,
    unit: 'see note',
    why: 'Fit of skills or tags 40%, nearness 25%, schedule overlap 15%, budget 10%, quantity 10%. Blue shows each factor on every match.',
  },
  proximityAdjacent: {
    key: 'proximityAdjacent',
    label: 'Nearness score for an adjacent neighbourhood',
    value: 0.7,
    unit: 'score',
    why: 'Same neighbourhood scores 1, adjacent 0.7, two steps away 0.4, elsewhere in the city 0.15.',
  },
} as const satisfies Record<string, Assumption>;

export type AssumptionKey = keyof typeof ASSUMPTIONS;

export const A = Object.fromEntries(
  Object.entries(ASSUMPTIONS).map(([k, v]) => [k, v.value]),
) as Record<AssumptionKey, number>;

export const MATCH_WEIGHTS = {
  fit: 0.4,
  proximity: 0.25,
  schedule: 0.15,
  budget: 0.1,
  quantity: 0.1,
};
