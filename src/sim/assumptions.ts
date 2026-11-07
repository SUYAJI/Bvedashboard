// Every number the model relies on, with a plain-language reason, so the
// application can show its own assumptions. Proposed, exploratory values for a
// demonstration. Not validated economics, and not reconstructions of anyone's
// historical formulas.

export interface Assumption {
  key: string;
  group: 'value' | 'projects' | 'people' | 'trust' | 'network';
  label: string;
  value: number;
  unit: string;
  why: string;
}

export const ASSUMPTIONS = {
  shadowHourValue: { key: 'shadowHourValue', group: 'value', label: 'Value of one contributed hour', value: 25, unit: '$ / hour', why: 'A nominal shadow price so that time, goods and money can sit on one scale. It is not a wage and nobody is paid it. Each kind of item has its own shadow price on the Storehouse page.' },
  retentionTime: { key: 'retentionTime', group: 'value', label: 'Local retention: time and skill swaps', value: 1.0, unit: 'share', why: 'Hours given between neighbours stay entirely in the neighbourhood.' },
  retentionGift: { key: 'retentionGift', group: 'value', label: 'Local retention: shared and pooled items', value: 0.9, unit: 'share', why: 'Most of the value of a lent or pooled item stays local; a little leaks to replacement and transport.' },
  retentionLocalPurchase: { key: 'retentionLocalPurchase', group: 'value', label: 'Local retention: buying from a neighbour', value: 0.65, unit: 'share', why: 'Local sellers re-spend part of each dollar locally and part on outside suppliers. A commonly quoted ballpark, used here as an assumption.' },
  retentionPledge: { key: 'retentionPledge', group: 'value', label: 'Local retention: money pledged to a project', value: 0.85, unit: 'share', why: 'Project budgets are mostly spent on local labour and materials.' },

  operateThreshold: { key: 'operateThreshold', group: 'projects', label: 'Lowest input level at which a place still runs', value: 0.25, unit: 'share', why: 'Each week a running place produces in proportion to its scarcest input. Below a quarter of any input it pauses rather than running badly.' },
  perishProduce: { key: 'perishProduce', group: 'projects', label: 'Produce lost per week in storage', value: 0.25, unit: 'share', why: 'Vegetables that are not eaten spoil. This is why pooling surplus through the Storehouse matters.' },
  toolBoost: { key: 'toolBoost', group: 'network', label: 'Building speed-up near a working tool library', value: 0.2, unit: 'share', why: 'When the tool library is lending within two neighbourhoods, building crews spend less time hunting for tools.' },
  childcareHours: { key: 'childcareHours', group: 'network', label: 'Hours freed for parents by the childcare co-op', value: 2, unit: 'hours / week', why: 'Parents near a running childcare co-op can give a couple more hours a week to other projects.' },
  ridesReach: { key: 'ridesReach', group: 'network', label: 'Nearness bonus while the ride dispatch runs', value: 0.15, unit: 'score', why: 'With rides available, a project two neighbourhoods away feels closer. Added to the nearness score, capped at 1.' },
  replicateWeeks: { key: 'replicateWeeks', group: 'network', label: 'Weeks a place must run well before it is copied', value: 3, unit: 'weeks', why: 'Success spreads: once an Open Kitchen or HAUS has run steadily, another neighbourhood proposes its own.' },

  baseJoinChance: { key: 'baseJoinChance', group: 'people', label: 'Weekly chance a free neighbour joins a well-matched project', value: 0.16, unit: 'probability', why: 'Keeps the world moving at a gentle pace, so your choices show up against a living background.' },
  momentumGain: { key: 'momentumGain', group: 'people', label: 'Momentum: how visible progress attracts help', value: 0.35, unit: 'multiplier', why: 'Neighbours are more likely to join places that are visibly moving. Participation attracts participation.' },
  pledgeChance: { key: 'pledgeChance', group: 'people', label: 'Chance of each pledge attempt', value: 0.3, unit: 'probability', why: 'Scaled by progress. Money follows visible progress, in small amounts, from people whose budgets allow it.' },
  pledgeAttempts: { key: 'pledgeAttempts', group: 'people', label: 'Pledge attempts per project per week', value: 3, unit: 'attempts', why: 'Up to three neighbours a week consider pledging to each project that is raising money.' },
  declutterChance: { key: 'declutterChance', group: 'people', label: 'Weekly chance a neighbour brings things to the Storehouse', value: 0.06, unit: 'probability', why: 'People clear out cupboards. A couple of tools, a box of parts, some paint: the Storehouse is where it goes instead of the kerb.' },
  fundMatch: { key: 'fundMatch', group: 'value', label: 'Cooperation Fund match on pledges', value: 1, unit: '$ per $', why: 'Pooled membership contributions match each neighbour\u2019s pledge one for one. A simple stand-in for the cooperative economics still to be modelled.' },
  fundWeekly: { key: 'fundWeekly', group: 'value', label: 'Cooperation Fund weekly limit', value: 900, unit: '$ / week', why: 'The most the fund can match across the whole city in a week. When it runs out, pledges count only at face value.' },
  newNeedChance: { key: 'newNeedChance', group: 'people', label: 'Weekly chance of a second new need', value: 0.5, unit: 'probability', why: 'At least one new need is posted every week. Needs keep arriving; a community network is never finished.' },
  proposalChance: { key: 'proposalChance', group: 'people', label: 'Weekly chance a neighbour who can see your post answers it', value: 0.45, unit: 'probability', why: 'Scaled by match quality. Only people your visibility settings allow can answer, which is the trade-off privacy makes.' },

  vouchChance: { key: 'vouchChance', group: 'trust', label: 'Weekly chance co-workers vouch for each other', value: 0.2, unit: 'probability', why: 'After two weeks working on the same project, people start to vouch for each other.' },
  vouchAfterExchange: { key: 'vouchAfterExchange', group: 'trust', label: 'Chance of a vouch after a completed exchange', value: 0.6, unit: 'probability', why: 'Keeping your word is how trust is earned.' },
  pledgeTrustLimit: { key: 'pledgeTrustLimit', group: 'trust', label: 'Largest pledge before you need to be known', value: 250, unit: '$', why: 'Small pledges from newcomers are welcome. Larger sums wait until someone in the network knows you.' },
} as const satisfies Record<string, Assumption>;

export type AssumptionKey = keyof typeof ASSUMPTIONS;

export const A = Object.fromEntries(Object.entries(ASSUMPTIONS).map(([k, v]) => [k, v.value])) as Record<AssumptionKey, number>;

export const MATCH_WEIGHTS = { fit: 0.4, proximity: 0.25, schedule: 0.15, budget: 0.1, quantity: 0.1 };

export const TRUST_RULES = [
  { level: 'known', rule: 'At least one vouch, or one completed exchange.' },
  { level: 'trusted', rule: 'Vouches from two different people, plus one completed exchange or two weeks on a project.' },
  { level: 'steward', rule: 'Vouches from six or more people and two completed exchanges.' },
] as const;

export const GATED_CATEGORIES = {
  housing: 'Housing exchanges and HAUS rooms need both people to be trusted, or both known and in the same pod.',
  care: 'Childcare and care work need both people to be trusted, or both known and in the same pod.',
  wellness: 'Bodywork and wellness sessions need both people to be at least known.',
} as const;
