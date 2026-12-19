// Read-only views over the economy for the interface and for Blue. Every number
// here is computed from the simulation's own records.

import type { World, Id, Project, EntryKind } from './types.ts';
import { bal, COMMONS, FUND } from './accounts.ts';
import {
  cashOf,
  runway,
  upkeepNow,
  expectedNet,
  conditionFactor,
  arrearsBlocked,
  runs,
  STOREHOUSE_PROJECT,
  creditsOutstanding,
} from './economy.ts';
import { A, ASSUMPTIONS } from './assumptions.ts';
import { openPhase, buildProgress } from './projects.ts';
import { ITEMS } from './items.ts';

export type FlowCat = 'hours' | 'goods' | 'money' | 'credits';

export const CAT_INFO: Record<
  FlowCat,
  {
    label: string;
    unit: string;
    color: string;
    tint: string;
    glyph: 'dash' | 'square' | 'disc' | 'ring';
    what: string;
  }
> = {
  hours: {
    label: 'Hours',
    unit: 'hours',
    color: '#121416',
    tint: '#ebebe8',
    glyph: 'dash',
    what: 'Time people give to places and to each other. Counted, never priced.',
  },
  goods: {
    label: 'Goods',
    unit: 'items',
    color: '#8a6a3c',
    tint: '#efe8dc',
    glyph: 'square',
    what: 'Produce, tools, materials and furniture. Counted as items; each kind has its own unit.',
  },
  money: {
    label: 'Simulated dollars',
    unit: 'sim $',
    color: '#3d4a46',
    tint: '#e4e8e6',
    glyph: 'disc',
    what: 'Invented money: dues, pledges, fees, rent and running costs. No real money exists anywhere in this simulation.',
  },
  credits: {
    label: 'Community Credits',
    unit: 'credits',
    color: '#1e5bd6',
    tint: '#e3ebfb',
    glyph: 'ring',
    what: 'A record of hours contributed, an hour for an hour, that can be used for help from neighbors and extras at places. Not money, not redeemable.',
  },
};

export type Basis = 'measured' | 'assumed' | 'estimated' | 'indicator';
export const BASIS_INFO: Record<Basis, string> = {
  measured:
    'Counted by the simulation: hours worked, items moved, simulated dollars and credits that changed hands.',
  assumed: 'A parameter of the model, listed on the model page.',
  estimated:
    'Converted onto one scale using shadow prices. Useful for comparison, not a measurement of value.',
  indicator: 'A composite score built from several measures. The formula is on the model page.',
};

// ---- Circulation -----------------------------------------------------------

export interface FlowLink {
  from: string;
  to: string;
  value: number;
}

/** Sum links of one category over the last `weeks` weeks, optionally folding neighborhoods into one node. */
export function flowLinks(
  w: World,
  cat: FlowCat,
  weeks: number,
  byHood = false,
  endWeek = w.week,
): FlowLink[] {
  const acc = new Map<string, number>();
  for (let wk = endWeek - weeks + 1; wk <= endWeek; wk++) {
    const l = w.links[wk];
    if (!l) continue;
    for (const [k, v] of Object.entries(l)) {
      const [c, from0, to0] = k.split('|');
      if (c !== cat) continue;
      const fold = (g: string) =>
        byHood ? g : g.startsWith('end:hood:') ? 'end:people' : g.startsWith('hood:') ? 'people' : g;
      const from = fold(from0);
      const to = fold(to0);
      if (from === to) continue;
      const key = `${from}|${to}`;
      acc.set(key, (acc.get(key) ?? 0) + v);
    }
  }
  return [...acc.entries()]
    .map(([k, value]) => {
      const [from, to] = k.split('|');
      return { from, to, value: Math.round(value * 10) / 10 };
    })
    .filter((x) => x.value > 0);
}

const SHORT: Record<string, string> = {
  'pj-open-kitchen-montavilla': 'Open Kitchen: Montavilla',
  'pj-open-kitchen-lents': 'Open Kitchen: Lents',
  'pj-haus-cully': 'HAUS: Cully house',
  'pj-haus-kenton': 'HAUS: Kenton duplex',
  'pj-haus-sellwood': 'HAUS: Sellwood bungalow',
  'pj-storehouse': 'Storehouse',
  'pj-lents-tool-library': 'Lents Tool Library',
  'pj-repair-cafe-stjohns': 'St. Johns Repair Cafe',
  'pj-alberta-music-lab': 'Youth Music Lab',
  'pj-foster-childcare': 'Childcare Co-op',
  'pj-sellwood-riverbank': 'Riverbank restoration',
  'pj-kenton-land-trust': 'Land trust study',
  'pj-bridgetown-rides': 'Ride dispatch',
};

export function groupLabel(w: World, g: string, cat?: FlowCat): string {
  if (g === 'src:pockets') return 'Neighbors’ own pockets';
  if (g === 'src:orgs') return 'Host organizations';
  if (g === 'src:users') return 'Fees, rent and donations';
  if (g === 'src:grown') return 'Grown here';
  if (g === 'src:bought') return 'Bought outside';
  if (g === 'commons') return 'Issued by the commons';
  if (g === 'end:commons') return 'Faded back to the commons';
  if (g === 'pool:fund') return 'Cooperation Fund';
  if (g === 'pool:store') return 'Storehouse';
  if (g === 'end:outside') return 'Spent outside the network';
  if (g === 'end:used') return 'Used up';
  if (g === 'end:spoiled') return 'Spoiled';
  if (g === 'end:eaten') return 'Eaten at home';
  if (g === 'people')
    return cat === 'hours' ? 'Neighbors giving time' : cat === 'goods' ? 'Neighbors’ homes' : 'Neighbors';
  if (g === 'end:people')
    return cat === 'goods' ? 'Neighbors’ homes' : cat === 'hours' ? 'Neighbors helped' : 'Neighbors';
  if (g.startsWith('place:')) {
    const id = g.slice(6);
    return SHORT[id] ?? w.projects.find((p) => p.id === id)?.name ?? id;
  }
  if (g.startsWith('end:hood:'))
    return `${w.neighborhoods.find((n) => n.id === g.slice(9))?.name ?? g} (receiving)`;
  if (g.startsWith('hood:')) return w.neighborhoods.find((n) => n.id === g.slice(5))?.name ?? g;
  return g;
}

/** Column of a node in the circulation view: 0 sources, 1 pools, 2 places, 3 destinations. */
export function groupColumn(g: string): number {
  if (g.startsWith('src:') || g === 'commons' || g === 'people' || g.startsWith('hood:')) return 0;
  if (g.startsWith('pool:')) return 1;
  if (g.startsWith('place:')) return 2;
  return 3;
}

export function groupLink(w: World, g: string): string | null {
  if (g === 'pool:fund') return '/economy/fund';
  if (g === 'pool:store') return '/places/sp-storehouse';
  if (g.startsWith('place:')) {
    const p = w.projects.find((x) => x.id === g.slice(6));
    return p ? `/places/${p.spaceId}` : null;
  }
  return null;
}

// ---- Money and credits by week ----------------------------------------------

export function journalTotals(
  w: World,
  cat: 'money' | 'credits',
  week: number,
): Partial<Record<EntryKind, number>> {
  const out: Partial<Record<EntryKind, number>> = {};
  for (const e of w.journal)
    if (e.cat === cat && e.week === week)
      out[e.kind] = Math.round(((out[e.kind] ?? 0) + e.amount) * 100) / 100;
  return out;
}

export interface CreditWeek {
  week: number;
  issued: number;
  recycled: number;
  redeemed: number;
  swaps: number;
  gifts: number;
  faded: number;
  outstanding: number;
}

export function creditWeeks(w: World, n = 12): CreditWeek[] {
  const out: CreditWeek[] = [];
  for (let wk = Math.max(1, w.week - n + 1); wk <= w.week; wk++) {
    const t = journalTotals(w, 'credits', wk);
    const snap = w.history.find((h) => h.week === wk);
    out.push({
      week: wk,
      issued: Math.round(t.earned ?? 0),
      recycled: Math.round(t.recycled ?? 0),
      redeemed: Math.round(t.redeemed ?? 0),
      swaps: Math.round(t.swap ?? 0),
      gifts: Math.round(t.gift ?? 0),
      faded: Math.round((t.expired ?? 0) + (t.retired ?? 0)),
      outstanding: snap?.creditsOut ?? 0,
    });
  }
  return out;
}

export function creditSummary(w: World) {
  const people = w.people.map((p) => ({ p, b: bal(w, 'credits', p.id) }));
  const holders = people.filter((x) => x.b > 0.5);
  const below = people.filter((x) => x.b < -0.5);
  const outstanding = creditsOutstanding(w);
  const recent = creditWeeks(w, 4);
  const spent = recent.reduce((s, x) => s + x.redeemed + x.swaps + x.gifts, 0);
  const issued = recent.reduce((s, x) => s + x.issued, 0);
  const recycled = recent.reduce((s, x) => s + x.recycled, 0);
  const sorted = people.map((x) => x.b).sort((a, b) => a - b);
  const median = sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0;
  return {
    outstanding,
    holders: holders.length,
    below: below.length,
    median: Math.round(median * 10) / 10,
    max: Math.round(Math.max(0, ...sorted)),
    /** Credits that changed hands in the last four weeks per credit held: how much they circulate. */
    velocity: outstanding > 0 ? Math.round((spent / outstanding) * 100) / 100 : 0,
    issued4: issued,
    recycled4: recycled,
    spent4: spent,
    balances: sorted,
  };
}

export function myStatement(w: World, personId: Id) {
  const rows = w.journal.filter(
    (e) =>
      (e.cat === 'credits' && (e.from === personId || e.to === personId)) ||
      (e.cat === 'money' && e.by === personId),
  );
  return rows.slice().reverse();
}

// ---- Places ---------------------------------------------------------------------

export type Health = 'thriving' | 'steady' | 'struggling' | 'stopped' | 'building' | 'complete';

export interface Viability {
  p: Project;
  health: Health;
  causes: string[];
  cash: number;
  runway: number;
  net: number;
  upkeep: number;
  condition: number;
  crew: number;
  supplies: number;
  utilization: number;
  spare: number;
  cashSeries: number[];
  fundIn: number;
}

export function viability(w: World, p: Project): Viability {
  const out = p.output[p.output.length - 1];
  const n = expectedNet(w, p);
  const crewR = p.operation.crew.length
    ? Math.min(...p.operation.crew.map((r) => Math.min(1, r.committed / r.needed)))
    : 1;
  const supR =
    out?.ratios.filter((r) => r.key.startsWith('supply:')).reduce((m, r) => Math.min(m, r.ratio), 1) ?? 1;
  const rw = runway(w, p);
  const causes: string[] = [];
  let health: Health;
  if (p.stage === 'building') {
    health = 'building';
    const ph = openPhase(p);
    const missing =
      ph?.requirements
        .filter((r) => r.kind !== 'crew' && r.committed < r.needed)
        .map((r) =>
          r.kind === 'funding'
            ? `$${Math.round(r.needed - r.committed)} for ${r.label.toLowerCase()}`
            : `${r.needed - r.committed} ${r.item ? ITEMS[r.item].unit : ''} of ${r.label.toLowerCase()}`,
        ) ?? [];
    if (missing.length) causes.push(`Still needs ${missing.join(', ')}.`);
    if (ph && ph.workDone < ph.workNeeded)
      causes.push(`${Math.round(ph.workNeeded - ph.workDone)} hours of work left on "${ph.label}".`);
  } else if (p.stage === 'complete') {
    health = 'complete';
    causes.push(`Reached its goal of ${p.operation.goal} ${p.operation.unit}.`);
  } else {
    if (arrearsBlocked(w, p))
      causes.push(`Owes $${Math.round(p.arrears)} in running costs and has stopped until it is paid.`);
    else if (p.arrears > 0) causes.push(`Owes $${Math.round(p.arrears)} in running costs.`);
    if (conditionFactor(p) < 1)
      causes.push(
        `In ${p.condition <= A.conditionPause ? 'too poor a' : 'worn'} condition (${Math.round(p.condition * 100)}%)${conditionFactor(p) === 0 ? ': it cannot open until repaired' : ', which cuts what it can do'}.`,
      );
    if (out?.bottleneck && !['Repairs', 'Unpaid running costs'].includes(out.bottleneck))
      causes.push(
        `Short of ${out.bottleneck.toLowerCase()} (${Math.round((out.ratios.find((r) => r.label === out.bottleneck)?.ratio ?? 0) * 100)}% of what it needs).`,
      );
    if (n.net < 0 && Number.isFinite(rw))
      causes.push(
        `Takes in $${Math.round(-n.net)} a week less than it costs; ${rw < 1 ? 'no' : Math.floor(rw)} ${Math.floor(rw) === 1 ? 'week' : 'weeks'} of cash left.`,
      );
    if (n.net >= 0 && p.operation.upkeep > 0)
      causes.push(
        `Covers its running costs ($${Math.round(n.income + n.sponsor)} in, $${Math.round(n.upkeep)} out a week).`,
      );
    const stopped = p.stage === 'paused';
    const frac = out?.fraction ?? 0;
    if (stopped) health = 'stopped';
    else if (frac < 0.7 || rw < 4 || p.arrears > 0 || conditionFactor(p) < 1) health = 'struggling';
    else if (n.net >= 0 && frac >= 0.95) health = 'thriving';
    else health = 'steady';
  }
  const util = out && runs(p) ? out.fraction : 0;
  return {
    p,
    health,
    causes,
    cash: cashOf(w, p),
    runway: rw,
    net: n.net,
    upkeep: upkeepNow(w, p),
    condition: p.condition,
    crew: crewR,
    supplies: supR,
    utilization: util,
    spare: runs(p) && p.id !== STOREHOUSE_PROJECT ? Math.max(0, 1 - util) : 0,
    cashSeries: p.output.slice(-16).map((o) => o.cash ?? 0),
    fundIn: w.fund.allocatedTo[p.id] ?? 0,
  };
}

export const HEALTH_LABEL: Record<Health, string> = {
  thriving: 'Thriving',
  steady: 'Steady',
  struggling: 'Struggling',
  stopped: 'Stopped',
  building: 'Being built',
  complete: 'Complete',
};
export const HEALTH_TONE: Record<Health, string> = {
  thriving: 'chip-moss',
  steady: 'chip-gray',
  struggling: 'chip-gold',
  stopped: 'chip-plum',
  building: 'chip-blue',
  complete: 'chip-gray',
};

// ---- Neighborhoods ----------------------------------------------------------

export interface HoodEcon {
  id: Id;
  name: string;
  people: number;
  hoursGiven: number;
  hoursHere: number;
  credits: number;
  fundIn: number;
  duesWeekly: number;
}

export function hoodEconomy(w: World, weeks = 4): HoodEcon[] {
  const given = new Map<Id, number>();
  const here = new Map<Id, number>();
  for (let wk = w.week - weeks + 1; wk <= w.week; wk++) {
    for (const [k, v] of Object.entries(w.links[wk] ?? {})) {
      if (!k.startsWith('hours|')) continue;
      const [, from, to] = k.split('|');
      if (from.startsWith('hood:')) given.set(from.slice(5), (given.get(from.slice(5)) ?? 0) + v);
      if (to.startsWith('place:')) {
        const p = w.projects.find((x) => x.id === to.slice(6));
        if (p) here.set(p.neighborhoodId, (here.get(p.neighborhoodId) ?? 0) + v);
      }
    }
  }
  return w.neighborhoods.map((n) => {
    const people = w.people.filter((p) => p.neighborhoodId === n.id);
    return {
      id: n.id,
      name: n.name,
      people: people.length,
      hoursGiven: Math.round(given.get(n.id) ?? 0),
      hoursHere: Math.round(here.get(n.id) ?? 0),
      credits: Math.round(people.reduce((s, p) => s + bal(w, 'credits', p.id), 0)),
      fundIn: Math.round(
        w.projects
          .filter((p) => p.neighborhoodId === n.id)
          .reduce((s, p) => s + (w.fund.allocatedTo[p.id] ?? 0), 0),
      ),
      duesWeekly: people.reduce((s, p) => s + p.dues, 0),
    };
  });
}

export function fundBalance(w: World) {
  return Math.round(bal(w, 'money', FUND));
}
export function commonsIssued(w: World) {
  return Math.round(-bal(w, 'credits', COMMONS));
}

/** Shadow-priced comparison across categories, clearly labeled as an estimate. */
export function shadowTotals(w: World, weeks = 4) {
  const hours = flowLinks(w, 'hours', weeks)
    .filter((l) => l.from === 'people')
    .reduce((s, l) => s + l.value, 0);
  let goodsValue = 0;
  for (let wk = w.week - weeks + 1; wk <= w.week; wk++)
    for (const e of w.ledger)
      if (
        e.week === wk &&
        (e.kind === 'pool-dispatch' || e.kind === 'item-to-project' || e.kind === 'item-gift') &&
        e.item
      )
        goodsValue += e.amount * ITEMS[e.item].value;
  let moneyIn = 0;
  for (let wk = w.week - weeks + 1; wk <= w.week; wk++) {
    const t = journalTotals(w, 'money', wk);
    moneyIn +=
      (t.dues ?? 0) +
      (t.pledge ?? 0) +
      (t.contribution ?? 0) +
      (t.sponsor ?? 0) +
      (t.income ?? 0) +
      (t.rent ?? 0);
  }
  return {
    hours: Math.round(hours),
    hoursValue: Math.round(hours * ASSUMPTIONS.shadowHourValue.value),
    goodsValue: Math.round(goodsValue),
    moneyIn: Math.round(moneyIn),
  };
}

export function placeProgress(p: Project) {
  return buildProgress(p);
}
