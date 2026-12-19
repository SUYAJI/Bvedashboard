// Neighborhood indicators, recorded every week so the map can replay history.
// All formulas are listed on the model page.

import type { World, Id, Category, HoodSnapshot, Snapshot } from './types.ts';
import { hops } from './geo-graph.ts';
import { trustOf, TRUST_SCORE } from './trust.ts';
import { stockCount } from './items.ts';
import { STOREHOUSE_ID } from './world/portland.ts';
import { bal, COMMONS, FUND } from './accounts.ts';

/** How much weekly output counts as "enough" for one neighborhood. */
export const BASELINE: Record<'food' | 'repair' | 'care' | 'housing', number> = {
  food: 60,
  repair: 18,
  care: 40,
  housing: 3,
};
export const INDICATOR_KEYS = [
  'coop',
  'food',
  'housing',
  'repair',
  'care',
  'participation',
  'trust',
] as const;
export type IndicatorKey = (typeof INDICATOR_KEYS)[number];
export const INDICATOR_LABEL: Record<IndicatorKey, string> = {
  coop: 'Cooperation',
  food: 'Food access',
  housing: 'Housing access',
  repair: 'Repair and tools',
  care: 'Care',
  participation: 'Participation',
  trust: 'Trust',
};
export const INDICATOR_HELP: Record<IndicatorKey, string> = {
  coop: '35% participation, 40% the mean of food, housing, repair and care access, 25% trust.',
  food: 'Meals from running Open Kitchens within reach, against 60 a week, blended with the share of food needs met here.',
  housing: 'HAUS rooms lived in within reach, against 3, blended with the share of housing needs met here.',
  repair:
    'Repairs, tool loans and workshop sessions within reach, against 18 a week, blended with repair needs met.',
  care: 'Care hours covered within reach, against 40 a week, blended with care needs met.',
  participation: 'Share of neighbors with an active commitment, a recent event or a recent exchange.',
  trust: 'Average trust level of the people who live here.',
};

const hopWeight = (h: number) => (h === 0 ? 1 : h === 1 ? 0.5 : h === 2 ? 0.2 : 0);

function served(w: World, hood: Id, cat: 'food' | 'repair' | 'care' | 'housing'): number {
  let total = 0;
  for (const p of w.projects) {
    if (p.stage !== 'operating') continue;
    const wt = hopWeight(hops(w, hood, p.neighborhoodId));
    if (!wt) continue;
    if (p.operation.satisfies === cat) {
      const amount = p.operation.housing
        ? p.residents.filter((r) => r.until === undefined || r.until > w.week).length
        : (p.output[p.output.length - 1]?.amount ?? 0);
      total += amount * wt;
    }
    if (p.operation.extra?.satisfies === cat) total += p.operation.extra.perWeek * 4 * wt;
  }
  return Math.min(1, total / BASELINE[cat]);
}

function metShare(w: World, hood: Id, cat: Category): number {
  const needs = w.postings.filter(
    (p) => p.kind === 'need' && p.neighborhoodId === hood && p.category === cat && p.status !== 'withdrawn',
  );
  if (!needs.length) return 0.4;
  return needs.filter((p) => p.status === 'fulfilled').length / needs.length;
}

export function hoodIndicators(w: World, hood: Id): HoodSnapshot {
  const people = w.people.filter((p) => p.neighborhoodId === hood);
  const active = people.filter(
    (p) =>
      w.commitments.some((c) => c.personId === p.id && c.status === 'active') ||
      w.events.some((e) => e.attendees.includes(p.id) && e.week >= w.week - 3 && e.week <= w.week) ||
      w.agreements.some((a) => (a.providerId === p.id || a.receiverId === p.id) && a.week >= w.week - 4),
  ).length;
  const participation = people.length ? active / people.length : 0;
  const access = (c: 'food' | 'repair' | 'care' | 'housing') =>
    Math.min(1, 0.6 * served(w, hood, c) + 0.4 * metShare(w, hood, c));
  const food = access('food');
  const housing = access('housing');
  const repair = access('repair');
  const care = access('care');
  const trust = people.length
    ? people.reduce((s, p) => s + TRUST_SCORE[trustOf(w, p.id).level], 0) / people.length
    : 0;
  const coop = 0.35 * participation + 0.4 * ((food + housing + repair + care) / 4) + 0.25 * trust;
  const openNeeds = w.postings.filter(
    (p) => p.kind === 'need' && p.status === 'open' && p.neighborhoodId === hood,
  ).length;
  const r = (x: number) => Math.round(x * 1000) / 1000;
  const links = w.links[w.week] ?? {};
  let hoursGiven = 0;
  for (const [k, v] of Object.entries(links)) if (k.startsWith(`hours|hood:${hood}|`)) hoursGiven += v;
  const credits = people.reduce((s, p) => s + bal(w, 'credits', p.id), 0);
  const fundIn = w.projects
    .filter((p) => p.neighborhoodId === hood)
    .reduce((s, p) => s + (w.fund.allocatedTo[p.id] ?? 0), 0);
  return {
    coop: r(coop),
    food: r(food),
    housing: r(housing),
    repair: r(repair),
    care: r(care),
    participation: r(participation),
    trust: r(trust),
    openNeeds,
    hoursGiven: Math.round(hoursGiven),
    credits: Math.round(credits),
    fundIn: Math.round(fundIn),
  };
}

export function snapshot(w: World): Snapshot {
  const hoods: Record<Id, HoodSnapshot> = {};
  for (const n of w.neighborhoods) hoods[n.id] = hoodIndicators(w, n.id);
  const meals = w.projects
    .filter((p) => p.initiative === 'open-kitchen')
    .reduce(
      (s, p) =>
        s + (p.output[p.output.length - 1]?.week === w.week ? p.output[p.output.length - 1].amount : 0),
      0,
    );
  const housed = w.projects.reduce(
    (s, p) => s + p.residents.filter((r) => r.until === undefined || r.until > w.week).length,
    0,
  );
  const value = Math.round(
    w.ledger
      .filter((x) => x.week === w.week && x.kind !== 'project-output')
      .reduce((s, x) => s + x.estValue, 0),
  );
  const running = w.projects.filter((p) => p.stage === 'operating').length;
  const paused = w.projects.filter((p) => p.stage === 'paused').length;
  const cash = Math.round(w.projects.reduce((s, p) => s + bal(w, 'money', p.id), 0));
  return {
    week: w.week,
    hoods,
    meals,
    housed,
    storehouse: stockCount(w.stock[STOREHOUSE_ID]),
    spoiled: Math.round(w.spoiledThisWeek),
    eaten: Math.round(w.eatenThisWeek ?? 0),
    value,
    fund: Math.round(bal(w, 'money', FUND)),
    creditsOut: Math.round(-bal(w, 'credits', COMMONS)),
    running,
    paused,
    people: w.people.length,
    cash,
  };
}

export function cityIndicator(s: Snapshot, key: IndicatorKey): number {
  const vals = Object.values(s.hoods).map((h) => h[key]);
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
}
