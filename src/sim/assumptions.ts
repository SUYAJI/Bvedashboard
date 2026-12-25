// Every number the model relies on, with a plain-language reason, so the
// application can show its own assumptions. These are hand-picked starting
// values, chosen to make the model behave plausibly. Change them and see what
// happens.

export interface Assumption {
  key: string;
  group: 'value' | 'projects' | 'people' | 'trust' | 'network' | 'economy' | 'credits' | 'fund';
  label: string;
  value: number;
  unit: string;
  why: string;
}

export const ASSUMPTIONS = {
  shadowHourValue: {
    key: 'shadowHourValue',
    group: 'value',
    label: 'Value of one contributed hour',
    value: 25,
    unit: '$ / hour',
    why: 'A nominal shadow price so that time, goods and money can sit on one scale. It is not a wage and nobody is paid it. Each kind of item has its own shadow price on the Storehouse page.',
  },
  retentionTime: {
    key: 'retentionTime',
    group: 'value',
    label: 'Local retention: time and skill swaps',
    value: 1.0,
    unit: 'share',
    why: 'Hours given between neighbors stay entirely in the neighborhood.',
  },
  retentionGift: {
    key: 'retentionGift',
    group: 'value',
    label: 'Local retention: shared and pooled items',
    value: 0.9,
    unit: 'share',
    why: 'Most of the value of a lent or pooled item stays local; a little leaks to replacement and transport.',
  },
  retentionLocalPurchase: {
    key: 'retentionLocalPurchase',
    group: 'value',
    label: 'Local retention: buying from a neighbor',
    value: 0.65,
    unit: 'share',
    why: 'Local sellers re-spend part of each dollar locally and part on outside suppliers. A commonly quoted ballpark, used here as an assumption.',
  },
  retentionPledge: {
    key: 'retentionPledge',
    group: 'value',
    label: 'Local retention: money pledged to a project',
    value: 0.85,
    unit: 'share',
    why: 'Project budgets are mostly spent on local labor and materials.',
  },

  operateThreshold: {
    key: 'operateThreshold',
    group: 'projects',
    label: 'Lowest input level at which a place still runs',
    value: 0.25,
    unit: 'share',
    why: 'Each week a running place produces in proportion to its scarcest input. Below a quarter of any input it pauses rather than running badly.',
  },
  perishProduce: {
    key: 'perishProduce',
    group: 'projects',
    label: 'Produce lost per week in storage',
    value: 0.25,
    unit: 'share',
    why: 'Vegetables that are not eaten spoil. This is why pooling surplus through the Storehouse matters.',
  },
  toolBoost: {
    key: 'toolBoost',
    group: 'network',
    label: 'Building speed-up near a working tool library',
    value: 0.2,
    unit: 'share',
    why: 'When the tool library is lending within two neighborhoods, building crews spend less time hunting for tools.',
  },
  childcareHours: {
    key: 'childcareHours',
    group: 'network',
    label: 'Hours freed for parents by the childcare co-op',
    value: 2,
    unit: 'hours / week',
    why: 'Parents near a running childcare co-op can give a couple more hours a week to other projects.',
  },
  ridesReach: {
    key: 'ridesReach',
    group: 'network',
    label: 'Nearness bonus while the ride dispatch runs',
    value: 0.15,
    unit: 'score',
    why: 'With rides available, a project two neighborhoods away feels closer. Added to the nearness score, capped at 1.',
  },
  replicateWeeks: {
    key: 'replicateWeeks',
    group: 'network',
    label: 'Weeks a place must run well before it is copied',
    value: 3,
    unit: 'weeks',
    why: 'Success spreads: once an Open Kitchen or HAUS has run steadily, another neighborhood proposes its own.',
  },

  baseJoinChance: {
    key: 'baseJoinChance',
    group: 'people',
    label: 'Weekly chance a free neighbor joins a well-matched project',
    value: 0.16,
    unit: 'probability',
    why: 'Keeps the world moving at a gentle pace, so your choices show up against a living background.',
  },
  momentumGain: {
    key: 'momentumGain',
    group: 'people',
    label: 'Momentum: how visible progress attracts help',
    value: 0.35,
    unit: 'multiplier',
    why: 'Neighbors are more likely to join places that are visibly moving. Participation attracts participation.',
  },
  pledgeChance: {
    key: 'pledgeChance',
    group: 'people',
    label: 'Chance of each pledge attempt',
    value: 0.3,
    unit: 'probability',
    why: 'Scaled by progress. Money follows visible progress, in small amounts, from people whose budgets allow it.',
  },
  pledgeAttempts: {
    key: 'pledgeAttempts',
    group: 'people',
    label: 'Pledge attempts per project per week',
    value: 3,
    unit: 'attempts',
    why: 'Up to three neighbors a week consider pledging to each project that is raising money.',
  },
  declutterChance: {
    key: 'declutterChance',
    group: 'people',
    label: 'Weekly chance a neighbor brings things to the Storehouse',
    value: 0.06,
    unit: 'probability',
    why: 'People clear out cupboards. A couple of tools, a box of parts, some paint: the Storehouse is where it goes instead of the kerb.',
  },
  newNeedChance: {
    key: 'newNeedChance',
    group: 'people',
    label: 'Weekly chance of a second new need',
    value: 0.5,
    unit: 'probability',
    why: 'At least one new need is posted every week. Needs keep arriving; a community network is never finished.',
  },
  proposalChance: {
    key: 'proposalChance',
    group: 'people',
    label: 'Weekly chance a neighbor who can see your post answers it',
    value: 0.45,
    unit: 'probability',
    why: 'Scaled by match quality. Only people your visibility settings allow can answer, which is the trade-off privacy makes.',
  },

  vouchChance: {
    key: 'vouchChance',
    group: 'trust',
    label: 'Weekly chance co-workers vouch for each other',
    value: 0.2,
    unit: 'probability',
    why: 'After two weeks working on the same project, people start to vouch for each other.',
  },
  vouchAfterExchange: {
    key: 'vouchAfterExchange',
    group: 'trust',
    label: 'Chance of a vouch after a completed exchange',
    value: 0.6,
    unit: 'probability',
    why: 'Keeping your word is how trust is earned.',
  },
  pledgeTrustLimit: {
    key: 'pledgeTrustLimit',
    group: 'trust',
    label: 'Largest pledge before you need to be known',
    value: 250,
    unit: '$',
    why: 'Small pledges from newcomers are welcome. Larger sums wait until someone in the network knows you.',
  },

  // ---- People over time ----
  attritionBase: {
    key: 'attritionBase',
    group: 'people',
    label: 'Weekly chance a volunteer steps back',
    value: 0.025,
    unit: 'probability',
    why: 'People move, change jobs, get tired. On average a crew place turns over about every forty weeks, so running places keep needing new people.',
  },
  attritionOverload: {
    key: 'attritionOverload',
    group: 'people',
    label: 'Extra chance of stepping back when overcommitted',
    value: 0.03,
    unit: 'probability',
    why: 'Someone giving more than four fifths of their available hours is more likely to drop something.',
  },
  attritionPaused: {
    key: 'attritionPaused',
    group: 'people',
    label: 'Extra chance of stepping back from a paused place',
    value: 0.05,
    unit: 'probability',
    why: 'Crews drift away from a place that keeps not opening its doors.',
  },
  attritionTies: {
    key: 'attritionTies',
    group: 'people',
    label: 'Lower chance of stepping back with friends on the crew',
    value: 0.012,
    unit: 'probability',
    why: 'People stay where they have vouched for and been vouched for by others.',
  },
  arrivalChance: {
    key: 'arrivalChance',
    group: 'people',
    label: 'Weekly chance a regular joins the network from a running Open Kitchen',
    value: 0.3,
    unit: 'probability',
    why: 'The long tables are how most newcomers arrive. Listening sessions bring a few more.',
  },
  populationCap: {
    key: 'populationCap',
    group: 'people',
    label: 'Members in a cohort',
    value: 144,
    unit: 'people',
    why: 'A cohort is twelve pods of twelve. Once it is full, newcomers wait for the next one.',
  },

  // ---- Running costs and condition ----
  conditionPause: {
    key: 'conditionPause',
    group: 'economy',
    label: 'Condition below which a place cannot run',
    value: 0.35,
    unit: 'share',
    why: 'A kitchen with a broken cooler or a house with a failed boiler closes until it is repaired.',
  },
  conditionFull: {
    key: 'conditionFull',
    group: 'economy',
    label: 'Condition above which wear does not reduce output',
    value: 0.7,
    unit: 'share',
    why: 'Between this and the pause threshold, output falls in proportion: a worn place still runs, less well.',
  },
  repairNearby: {
    key: 'repairNearby',
    group: 'economy',
    label: 'Less wear near a running repair cafe or tool library',
    value: 0.3,
    unit: 'share',
    why: 'Small fixes happen before they become big ones when tools and repairers are close.',
  },
  arrearsLimit: {
    key: 'arrearsLimit',
    group: 'economy',
    label: 'Weeks of unpaid running costs before a place stops',
    value: 3,
    unit: 'weeks',
    why: 'Utilities and insurance can be late for a while, not forever.',
  },
  reserveWeeks: {
    key: 'reserveWeeks',
    group: 'economy',
    label: 'Weeks of running costs a place keeps before sharing surplus',
    value: 8,
    unit: 'weeks',
    why: 'A place with income keeps a cushion first, then shares what is left over.',
  },
  surplusShare: {
    key: 'surplusShare',
    group: 'economy',
    label: 'Share of surplus a place sends to the Cooperation Fund',
    value: 0.25,
    unit: 'share',
    why: 'The value-distribution idea from the first prototype: what one place earns beyond its needs helps the next place start.',
  },
  bulkDiscount: {
    key: 'bulkDiscount',
    group: 'economy',
    label: 'Discount when the Storehouse buys for everyone',
    value: 0.3,
    unit: 'share',
    why: 'Buying staples and winter produce together, by the pallet, costs less than each kitchen buying its own.',
  },

  // ---- Gatherings the member calls ----
  hostWeeksAhead: {
    key: 'hostWeeksAhead',
    group: 'network',
    label: 'How far ahead a member can call a gathering',
    value: 3,
    unit: 'weeks',
    why: 'Far enough for word to reach other pods, near enough that people still remember saying yes.',
  },
  firstToCome: {
    key: 'firstToCome',
    group: 'network',
    label: 'Most people of a pod who sign up as soon as a gathering is called',
    value: 4,
    unit: 'people',
    why: 'The few who are free then and care about what it is for. The rest hear of it week by week.',
  },

  // ---- Community Credits ----
  creditPerHour: {
    key: 'creditPerHour',
    group: 'credits',
    label: 'Credits earned per hour of work at a place',
    value: 10,
    unit: 'credits / hour',
    why: 'Every hour counts the same, whoever gives it: the time-bank principle. Ten to the hour leaves room for half hours and small favors. Credits record contribution; they are not wages and are never money.',
  },
  earnLimit: {
    key: 'earnLimit',
    group: 'credits',
    label: 'Most credits issued at once for taking part',
    value: 50,
    unit: 'credits',
    why: 'Learning and showing up are contribution too, in small amounts. The cap keeps them small beside an hour of work.',
  },
  lessonCredits: {
    key: 'lessonCredits',
    group: 'credits',
    label: 'Credits for finishing a guided experience',
    value: 10,
    unit: 'credits',
    why: 'The same as an hour of work, because what is learned comes back to the pod.',
  },
  answerCredits: {
    key: 'answerCredits',
    group: 'credits',
    label: 'Credits for answering in a live session',
    value: 20,
    unit: 'credits',
    why: 'Saying what you have or need in front of the cohort is what lets anyone match it.',
  },
  creditLine: {
    key: 'creditLine',
    group: 'credits',
    label: 'How far below zero a known member may go',
    value: 100,
    unit: 'credits',
    why: 'Newcomers can receive help before they have given any. A known member may go ten hours below zero. Someone new gets half of that, a trusted member twice and a steward three times. It is a line of trust, not a debt anyone collects.',
  },
  demurrage: {
    key: 'demurrage',
    group: 'credits',
    label: 'Weekly fade of balances above the floor',
    value: 0.03,
    unit: 'share',
    why: 'Credits are for using. Balances above the floor slowly return to the commons, so nobody can hoard a claim on other people\u2019s time.',
  },
  demurrageFloor: {
    key: 'demurrageFloor',
    group: 'credits',
    label: 'Balance that never fades',
    value: 120,
    unit: 'credits',
    why: 'A working buffer of a dozen hours is always kept whole.',
  },
  placeCreditCap: {
    key: 'placeCreditCap',
    group: 'credits',
    label: 'Most credits a place holds before returning them',
    value: 400,
    unit: 'credits',
    why: 'Places pay their crews from credits they have taken in first. Beyond this they return the rest to the commons.',
  },
  simRedeemChance: {
    key: 'simRedeemChance',
    group: 'credits',
    label: 'Weekly chance a neighbor with credits uses some',
    value: 0.3,
    unit: 'probability',
    why: 'People spend credits on extras nearby: a bench session, a recording hour, a ride for an errand.',
  },
  creditSwapBoost: {
    key: 'creditSwapBoost',
    group: 'credits',
    label: 'How much likelier a swap is when the receiver can reciprocate',
    value: 1.5,
    unit: 'multiplier',
    why: 'People ask for help more readily when they can give something back. An assumption about behavior, not a measurement.',
  },
  householdProduce: {
    key: 'householdProduce',
    group: 'people',
    label: 'Garden produce a household eats each week',
    value: 1,
    unit: 'boxes',
    why: 'People who grow or receive vegetables eat some of them at home before anything is shared or spoils. One box a week is a modest household share; it is counted as eaten at home, not spoiled.',
  },
  creditRetention: {
    key: 'creditRetention',
    group: 'credits',
    label: 'Lower chance of stepping back after using credits',
    value: 0.008,
    unit: 'probability',
    why: 'People who have recently got something back for their hours stay a little longer. The claimed mechanism of time banks, modeled here as an assumption.',
  },
  reciprocity: {
    key: 'reciprocity',
    group: 'credits',
    label: 'Extra willingness to join a crew for people below zero',
    value: 0.3,
    unit: 'share',
    why: 'Someone who has received help is a little more likely to give some.',
  },

  // ---- The Cooperation Fund ----
  fundSeed: {
    key: 'fundSeed',
    group: 'fund',
    label: 'Fund balance at the start',
    value: 1800,
    unit: 'simulated $',
    why: 'An invented starting balance, as if carried over from earlier fundraising. No real money is involved anywhere.',
  },
  roundWeeks: {
    key: 'roundWeeks',
    group: 'fund',
    label: 'Weeks between allocation rounds',
    value: 4,
    unit: 'weeks',
    why: 'Members decide together once a month, at the listening session.',
  },
  reserveFloor: {
    key: 'reserveFloor',
    group: 'fund',
    label: 'Share of the fund kept in reserve at each round',
    value: 0.2,
    unit: 'share',
    why: 'Some money is always held back for emergencies. Drafts may keep more, never less.',
  },
  duesComfortable: {
    key: 'duesComfortable',
    group: 'fund',
    label: 'Weekly dues, comfortable budgets',
    value: 8,
    unit: 'simulated $',
    why: 'Members pay what fits. These three bands are invented values.',
  },
  duesModest: {
    key: 'duesModest',
    group: 'fund',
    label: 'Weekly dues, modest budgets',
    value: 3,
    unit: 'simulated $',
    why: 'Members pay what fits.',
  },
  duesTight: {
    key: 'duesTight',
    group: 'fund',
    label: 'Weekly dues, tight budgets',
    value: 1,
    unit: 'simulated $',
    why: 'A dollar a week makes someone a member with a vote. Nobody is excluded for paying nothing.',
  },
  matchPool: {
    key: 'matchPool',
    group: 'fund',
    label: 'Pledge-match request each round',
    value: 400,
    unit: 'simulated $',
    why: 'Members can choose to set money aside to match neighbors\u2019 pledges one for one. It competes with every other request.',
  },
} as const satisfies Record<string, Assumption>;

export type AssumptionKey = keyof typeof ASSUMPTIONS;

export const A = Object.fromEntries(Object.entries(ASSUMPTIONS).map(([k, v]) => [k, v.value])) as Record<
  AssumptionKey,
  number
>;

export const GROUP_LABEL: Record<Assumption['group'], string> = {
  value: 'Value and shadow prices',
  projects: 'Places',
  people: 'People',
  trust: 'Trust',
  network: 'Effects between places',
  economy: 'Running costs',
  credits: 'Community Credits',
  fund: 'Cooperation Fund',
};

export const MATCH_WEIGHTS = { fit: 0.4, proximity: 0.25, schedule: 0.15, budget: 0.1, quantity: 0.1 };

export const TRUST_RULES = [
  { level: 'known', rule: 'At least one vouch, or one completed exchange.' },
  {
    level: 'trusted',
    rule: 'Vouches from two different people, plus one completed exchange or two weeks on a project.',
  },
  { level: 'steward', rule: 'Vouches from six or more people and two completed exchanges.' },
] as const;

export const GATED_CATEGORIES = {
  housing:
    'Housing exchanges and HAUS rooms need both people to be trusted, or both known and in the same pod.',
  care: 'Childcare and care work need both people to be trusted, or both known and in the same pod.',
  wellness: 'Bodywork and wellness sessions need both people to be at least known.',
} as const;
