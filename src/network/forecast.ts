// The whole cycle, a week at a time. The weeks that have gone by are kept as they were. The rest are
// the same world run on from today, so what the console shows ahead of the member is the engine's
// own work and moves with everything anybody does. The cycle can also be run again from its first
// day with something taken away, to see what that thing carries.
import { runFuture } from '../sim/futures.ts';
import { cityIndicator, INDICATOR_KEYS, type IndicatorKey } from '../sim/indicators.ts';
import { buildProgress } from '../sim/projects.ts';
import { trustOf, type TrustLevel } from '../sim/trust.ts';
import type { ExchangeKind, Id, Policy, World } from '../sim/types.ts';
import { generateWorld } from '../sim/world/generate.ts';
import { CYCLE_LENGTH, dayOf, weekOf } from './cycle.ts';

/** What can move from one pod to another. */
type MoveKind = 'time' | 'goods' | 'money' | 'room';

const KIND: Partial<Record<ExchangeKind, MoveKind>> = {
  'time-to-project': 'time',
  'skill-swap': 'time',
  'item-to-project': 'goods',
  'item-gift': 'goods',
  'pool-deposit': 'goods',
  'pool-dispatch': 'goods',
  'money-to-project': 'money',
  'local-purchase': 'money',
  'space-share': 'room',
};

export const LEVELS: readonly TrustLevel[] = ['new', 'known', 'trusted', 'steward'];

/** Something one person gave: when, between which pods, by their place in the list of pods, and its worth. */
interface Move {
  day: number;
  from: number;
  to: number;
  kind: MoveKind;
  worth: number;
}

interface PlaceWeek {
  id: Id;
  built: number;
  running: boolean;
}

export interface Week {
  week: number;
  moves: Move[];
  /** Hours each person gave, and how far each is trusted as a place in LEVELS, in the order of the world's people. */
  hours: number[];
  levels: number[];
  places: PlaceWeek[];
  meals: number;
  /** Rooms somebody is living in. */
  rooms: number;
  /** Dollars the Cooperation Fund holds, and what it sent to each place this week. */
  fund: number;
  granted: Array<{ to: Id; dollars: number }>;
  /** Community Credits in members' hands. */
  credits: number;
  indicators: Record<IndicatorKey, number>;
  /** How well each pod is cooperating, 0 to 1, in the order of the world's pods. */
  coop: number[];
}

/** What the cycle can be run without. */
const PARTS = ['store', 'fund', 'credits', 'you'] as const;
export type Part = (typeof PARTS)[number];

const POLICY: Partial<Record<Part, Partial<Policy>>> = {
  store: { storehouse: false },
  fund: { fund: false },
  credits: { credits: false },
};

/** The last week that has a day in the cycle. */
const LAST_WEEK = weekOf(CYCLE_LENGTH);

/** Which pod anything in the world belongs to: a person by their pod, and the rest by where it stands. */
function podsOf(world: World) {
  const at = new Map(world.pods.map((pod, i) => [pod.id, i]));
  const hood = new Map(world.pods.map((pod, i) => [pod.neighborhoodId, i]));
  const of = new Map<Id, number | undefined>();
  for (const person of world.people) of.set(person.id, at.get(person.podId));
  for (const thing of [...world.projects, ...world.orgs]) of.set(thing.id, hood.get(thing.neighborhoodId));
  return of;
}

/** One week as it stands in a world. */
export function readWeek(world: World): Week {
  const { week } = world;
  const pod = podsOf(world);
  const person = new Map(world.people.map((p, i) => [p.id, i]));
  const hours = world.people.map(() => 0);
  const moves: Move[] = [];
  for (const entry of world.ledger) {
    const kind = KIND[entry.kind];
    if (entry.week !== week || !kind) continue;
    const giver = person.get(entry.fromId);
    if (kind === 'time' && giver !== undefined) hours[giver] += entry.amount;
    const [from, to] = [pod.get(entry.fromId), pod.get(entry.toId)];
    if (from === undefined || to === undefined) continue;
    moves.push({
      day: Math.min(CYCLE_LENGTH, dayOf(week, entry.id)),
      from,
      to,
      kind,
      worth: Math.round(entry.estValue),
    });
  }
  const now = world.history.at(-1)!;
  const decided = world.fund.rounds.find((r) => r.status === 'decided' && r.decidesWeek === week);
  const sent = new Map<Id, number>();
  for (const proposal of decided?.proposals ?? []) {
    const dollars = decided?.allocations?.[proposal.id] ?? 0;
    if (dollars > 0 && pod.get(proposal.projectId) !== undefined)
      sent.set(proposal.projectId, (sent.get(proposal.projectId) ?? 0) + dollars);
  }
  return {
    week,
    moves: moves.sort((a, b) => a.day - b.day),
    hours: hours.map((n) => Math.round(n * 10) / 10),
    levels: world.people.map((p) => LEVELS.indexOf(trustOf(world, p.id).level)),
    places: world.projects.map((p) => ({
      id: p.id,
      built: Math.round(buildProgress(p) * 100) / 100,
      running: p.stage === 'operating',
    })),
    meals: now.meals,
    rooms: now.housed,
    fund: now.fund ?? 0,
    granted: [...sent].map(([to, dollars]) => ({ to, dollars })),
    credits: now.creditsOut ?? 0,
    indicators: Object.fromEntries(
      INDICATOR_KEYS.map((key) => [key, Math.round(cityIndicator(now, key) * 1000) / 1000]),
    ) as Record<IndicatorKey, number>,
    coop: world.pods.map((p) => now.hoods[p.neighborhoodId]?.coop ?? 0),
  };
}

function runOn(world: World, policy?: Partial<Policy>): { weeks: Week[]; end: World } {
  const weeks: Week[] = [];
  let end = world;
  const left = LAST_WEEK - world.week;
  if (left > 0)
    runFuture(world, { id: 'on', label: 'On', kind: 'policy', policy, color: '' }, left, (w) => {
      weeks.push(readWeek(w));
      end = w;
    });
  return { weeks, end };
}

export interface Cycle {
  weeks: Week[];
  /** The world on the last day, for what only it can answer: who and what is in it. */
  end: World;
}

const ahead = new WeakMap<World, Cycle>();

/** Every week of the cycle: those behind the member, this one, and those the world is heading into. */
export function cycleOf(world: World, gone: readonly Week[]): Cycle {
  const known = ahead.get(world);
  if (known) return known;
  const { weeks, end } = runOn(world);
  const cycle = { weeks: [...gone, readWeek(world), ...weeks], end };
  ahead.set(world, cycle);
  return cycle;
}

const without = new Map<string, Week[]>();

/**
 * The same ninety days from the first of them, with the same people and the same luck, and with
 * these parts taken away. The member does nothing in it, which is what taking them away means.
 */
export function cycleWithout(seed: number, arrive: (world: World) => World, parts: readonly Part[]): Week[] {
  const key = `${seed} ${PARTS.filter((part) => parts.includes(part)).join(' ')}`;
  let weeks = without.get(key);
  if (!weeks) {
    const world = arrive(generateWorld(seed));
    const policy = Object.assign({}, ...parts.map((part) => POLICY[part] ?? {})) as Partial<Policy>;
    weeks = [readWeek(world), ...runOn(world, policy).weeks];
    without.set(key, weeks);
  }
  return weeks;
}
