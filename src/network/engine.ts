// The engine a visitor runs: the world, the network said from it, and the day it is. Everything is
// rebuilt from a seed and the list of steps taken, so the same visit always gives the same world.
import { applyAction } from '../sim/engine.ts';
import { trustOf } from '../sim/trust.ts';
import type { Action, Id, World } from '../sim/types.ts';
import { generateWorld } from '../sim/world/generate.ts';
import { MEMBER_NEIGHBORHOOD } from '../sim/world/roster.ts';
import { CYCLE_LENGTH, dayOf, START_DAY, weekOf } from './cycle.ts';
import { rootFor } from './draft.ts';
import type { Book } from './fuel.ts';
import { cycleWithout, readWeek, type Part, type Week } from './forecast.ts';
import { settleDay } from './holo.ts';
import { keyringFor } from './keys.ts';
import { extend, recordsOf, type Network } from './network.ts';
import { postFrom, subjectOf } from './say.ts';
import { allowed } from './social-dna.ts';
import { ask, connections, grantNewcomers, openSynergy, type Question, type Synergy } from './synergy.ts';

const DEFAULT_SEED = 2018;

/**
 * Something the member does, or the passing of a day. Answering a post is two engine actions in
 * one: the member says the other half of it, and the two are agreed. An offer of hours can be taken
 * up in part, and what is left stays open.
 */
export type Step =
  | Action
  | { type: 'next-day' }
  | { type: 'answer'; postingId: Id; hours?: number }
  /** Something the member typed: a have or a want, in their own words. */
  | { type: 'say'; kind: 'offer' | 'need'; text: string }
  /**
   * An answer to one of the questions a member's Blueprint DNA starts from: something they have to
   * share, a talent, something they want, or the project they are working toward.
   */
  | { type: 'declare'; what: Declared; text: string }
  /** A question for the cohort: who holds this? It travels outward from the member. */
  | { type: 'ask'; text: string }
  /** The member takes up the answer a question found: the two of them agree. */
  | { type: 'introduce'; questionId: string };

export type Declared = 'have' | 'talent' | 'want' | 'project';

export interface Engine {
  seed: number;
  /** Every step taken since the start. With the seed, this is the whole save. */
  steps: Step[];
  /** The day of the cycle. */
  today: number;
  world: World;
  network: Network;
  /** Questions that have travelled the cohort, and everyone's SynergyFuel. */
  synergy: Synergy;
  /** What each member owes or is owed for hosting, in HoloFuel. */
  hosting: Book;
  /** The weeks of the cycle that have gone by, as each one closed. */
  gone: Week[];
}

/** The member joins their pod. Everything after that is theirs to do. */
const ARRIVAL: Action = {
  type: 'arrive',
  name: 'You',
  neighborhoodId: MEMBER_NEIGHBORHOOD,
  skills: ['hosting', 'organizing', 'outreach'],
  interests: ['food', 'organizing'],
  schedule: ['weekday-eve', 'weekend'],
  hoursPerWeek: 6,
  budget: 'modest',
  holdings: {},
};

/**
 * The world every visitor starts in: day 1 of the cycle. The cohort and its places are already
 * there, with what people said before the cycle began, and the member has just joined their pod.
 */
export async function startEngine(seed = DEFAULT_SEED): Promise<Engine> {
  const keyring = keyringFor(seed);
  const before = generateWorld(seed);
  const cohort = await extend(null, before, 0, keyring);
  const world = applyAction(before, ARRIVAL);
  const network = await extend(cohort, world, START_DAY, keyring);
  // What people asked for in the days before the cycle has already gone round.
  const synergy = await askAround(world, openSynergy(world), (day) => day <= START_DAY);
  return { seed, steps: [], today: START_DAY, world, network, synergy, hosting: {}, gone: [] };
}

const questionFor = (postingId: Id) => `q-${postingId}`;

/** The most questions the cohort sends out in one day. */
const QUESTIONS_A_DAY = 3;

/** Other members' new requests for help go out as questions, each on the day it was said. */
async function askAround(world: World, synergy: Synergy, due: (day: number) => boolean): Promise<Synergy> {
  const asked = new Set(synergy.questions.map((q) => q.id));
  const fresh = world.postings
    .filter(
      (p) =>
        p.kind === 'need' &&
        p.resource === 'skill' &&
        p.ownerId !== world.player?.personId &&
        p.createdWeek >= -1 &&
        !asked.has(questionFor(p.id)) &&
        world.people.some((person) => person.id === p.ownerId),
    )
    .map((p) => ({ posting: p, day: dayOf(p.createdWeek, rootFor('intent', p.id)) }))
    .filter(({ day }) => due(day))
    .slice(0, QUESTIONS_A_DAY);
  for (const { posting, day } of fresh)
    synergy = await ask(world, synergy, {
      id: questionFor(posting.id),
      asker: posting.ownerId,
      text: posting.title,
      tags: posting.tags,
      category: posting.category,
      day,
    });
  return synergy;
}

const partyOf = (world: World, id: Id) => ({
  trust: trustOf(world, id).level,
  pod: world.people.find((p) => p.id === id)?.podId,
});

/** Whether the pod's Social DNA lets the member and a post's owner work together. */
function dnaAllows(world: World, postingId: Id): Promise<boolean> {
  const me = world.player?.personId;
  const theirs = world.postings.find((p) => p.id === postingId);
  if (!me || !theirs || theirs.item || !world.people.some((p) => p.id === theirs.ownerId))
    return Promise.resolve(true);
  const [giver, receiver] = theirs.kind === 'offer' ? [theirs.ownerId, me] : [me, theirs.ownerId];
  return allowed(partyOf(world, giver), partyOf(world, receiver), theirs.category);
}

/**
 * The member takes up what a question found. The person it reached says their half, an offer of
 * what was asked for, and the two are agreed.
 */
function introduce(world: World, question: Question | undefined): World {
  const me = world.player?.personId;
  if (!me || !question || question.asker !== me || question.state !== 'answered' || !question.answerer)
    return world;
  const posted = question.id.slice(2);
  const asked = world.postings.some((p) => p.id === posted && p.ownerId === me && p.status === 'open')
    ? world
    : applyAction(world, postFrom('need', question.text));
  const need =
    asked.postings.find((p) => p.id === posted && p.ownerId === me) ??
    (asked === world ? undefined : asked.postings.at(-1));
  const answerer = asked.people.find((p) => p.id === question.answerer);
  if (!need || need.status !== 'open' || !answerer) return world;
  const offered: World = structuredClone(asked);
  offered.counter += 1;
  const offer = {
    ...structuredClone(need),
    id: `o-${offered.counter.toString(36)}`,
    kind: 'offer' as const,
    ownerId: answerer.id,
    neighborhoodId: answerer.neighborhoodId,
    schedule: answerer.schedule,
    visibility: 'network' as const,
    price: 0,
    createdWeek: offered.week,
  };
  offered.postings.push(offer);
  const agreed = applyAction(offered, { type: 'exchange', offerId: offer.id, needId: need.id });
  return agreed === offered ? world : agreed;
}

const clean = (text: string) => text.trim().replace(/\s+/g, ' ').slice(0, 120);

/** A talent in a word or two, for one the engine has no name for: "I can juggle" is kept as "juggle". */
const named = (text: string) =>
  clean(text)
    .toLowerCase()
    .replace(/^(i can|i am good at|i'm good at|i know how to|i know|i do|i)\s+/, '')
    .replace(/[^a-z0-9 ]/g, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 3)
    .join('-');

/** The skills a line of text names, in the engine's own words for them. */
function skillsIn(world: World, text: string): string[] {
  const subject = subjectOf(text);
  if (!subject.known) return [];
  const held = new Set(world.people.flatMap((p) => p.skills));
  const real = subject.tags.filter((tag) => held.has(tag));
  return real.length > 0 ? real : subject.tags.slice(0, 1);
}

/** What the member says about themselves becomes part of the world: an offer, a talent, a request or a project. */
function declare(world: World, what: Declared, said: string): World {
  const text = clean(said);
  if (!text) return world;
  switch (what) {
    case 'have': {
      // Something to share is an offer. When its words name a skill, the member holds that skill too.
      const skilled = applyAction(world, { type: 'add-skills', skills: skillsIn(world, text) });
      const offered = applyAction(skilled, postFrom('offer', text));
      return offered === skilled ? world : offered;
    }
    case 'talent': {
      const skills = skillsIn(world, text);
      return applyAction(world, { type: 'add-skills', skills: skills.length > 0 ? skills : [named(text)] });
    }
    case 'want':
      return applyAction(world, postFrom('need', text));
    case 'project': {
      const { category, tags, known } = subjectOf(text);
      return applyAction(world, { type: 'set-project', title: text, category, tags: known ? tags : [] });
    }
  }
}

/** A want the member says for themselves, which goes out to the cohort as a question. */
const wantSaid = (next: Step) =>
  (next.type === 'say' && next.kind === 'need') || (next.type === 'declare' && next.what === 'want');

/** The member answers someone's offer or request: they say their half, and the two are agreed. */
function answer(world: World, postingId: Id, hours = Infinity): World {
  const theirs = world.postings.find((p) => p.id === postingId && p.status === 'open');
  if (!theirs || theirs.ownerId === world.player?.personId) return world;
  const said = applyAction(world, {
    type: 'post',
    kind: theirs.kind === 'need' ? 'offer' : 'need',
    resource: theirs.resource,
    category: theirs.category,
    tags: theirs.tags,
    title: theirs.title,
    quantity: Math.min(theirs.quantity, Math.max(1, Math.floor(hours))),
    unit: theirs.unit,
    item: theirs.item,
    schedule: theirs.schedule,
  });
  const mine = said.postings.at(-1);
  if (said === world || !mine) return world;
  const [offerId, needId] = theirs.kind === 'need' ? [mine.id, theirs.id] : [theirs.id, mine.id];
  const agreed = applyAction(said, { type: 'exchange', offerId, needId });
  return agreed === said ? world : agreed;
}

/** Take one step. A step the world or the Social DNA refuses leaves the engine as it was. */
export async function step(engine: Engine, next: Step): Promise<Engine> {
  let { world, today, synergy, hosting, gone } = engine;
  const me = world.player?.personId;
  const before = world.postings.length;
  switch (next.type) {
    case 'next-day':
      if (today >= CYCLE_LENGTH) return engine;
      today += 1;
      if (weekOf(today) > world.week) {
        gone = [...gone, readWeek(world)];
        world = applyAction(world, { type: 'advance-week' });
      }
      break;
    case 'answer':
      if (!(await dnaAllows(world, next.postingId))) return engine;
      world = answer(world, next.postingId, next.hours);
      break;
    case 'exchange': {
      const mine = world.postings.find(
        (p) => (p.id === next.offerId || p.id === next.needId) && p.ownerId === me,
      );
      const theirs = mine?.id === next.offerId ? next.needId : next.offerId;
      if (!(await dnaAllows(world, theirs))) return engine;
      world = applyAction(world, next);
      break;
    }
    case 'meet': {
      // An introduction only stands through somebody who knows both of them.
      const { through, personId } = next;
      if (through && me) {
        const graph = connections(world);
        if (!graph.hasEdge(me, through) || !graph.hasEdge(through, personId)) return engine;
      }
      world = applyAction(world, next);
      break;
    }
    case 'say':
      world = applyAction(world, postFrom(next.kind, next.text));
      break;
    case 'declare':
      world = declare(world, next.what, next.text);
      break;
    case 'ask':
      break;
    case 'introduce':
      world = introduce(
        world,
        synergy.questions.find((q) => q.id === next.questionId),
      );
      break;
    default:
      world = applyAction(world, next);
  }
  if (world === engine.world && next.type !== 'ask' && next.type !== 'next-day') return engine;

  // What the member has just done is said now. What the week's turn produced waits for its own day.
  const already = next.type === 'next-day' ? null : recordsOf(engine.network, engine.world);
  const network =
    next.type === 'ask'
      ? engine.network
      : await extend(
          engine.network,
          world,
          today,
          keyringFor(engine.seed),
          already ? (root) => !already.has(root) : undefined,
        );

  synergy = grantNewcomers(world, synergy);
  if (next.type === 'next-day') {
    synergy = await askAround(world, synergy, (day) => day === today);
    hosting = settleDay(hosting, network, today);
  } else if (me && wantSaid(next) && world.postings.length > before) {
    // A want the member says for themselves goes out to the cohort as a question.
    const posting = world.postings.at(-1)!;
    synergy = await ask(world, synergy, {
      id: questionFor(posting.id),
      asker: me,
      text: posting.title,
      tags: posting.tags,
      category: posting.category,
      day: today,
    });
  } else if (me && next.type === 'ask') {
    const text = next.text.trim().replace(/\s+/g, ' ').slice(0, 120);
    if (!text) return engine;
    // What is asked for: the subject its words point to, and any skill somebody holds that it names.
    const subject = subjectOf(text);
    const words = new Set(text.toLowerCase().split(/[^a-z]+/));
    const named = [...new Set(world.people.flatMap((p) => p.skills))].filter((skill) => words.has(skill));
    synergy = await ask(world, synergy, {
      id: `q-ask-${engine.steps.length}`,
      asker: me,
      text,
      category: subject.category,
      tags: [...new Set([...(subject.known ? subject.tags : []), ...named])],
      day: today,
    });
  }
  return { ...engine, steps: [...engine.steps, next], today, world, network, synergy, hosting, gone };
}

/** The same cycle from its first day with parts of it taken away. */
export const rerunWithout = (engine: Engine, parts: readonly Part[]): Week[] =>
  cycleWithout(engine.seed, (world) => applyAction(world, ARRIVAL), parts);

/** The engine a seed and a list of steps lead to. */
export async function replay(seed: number | undefined, steps: Step[]): Promise<Engine> {
  let engine = await startEngine(seed);
  for (const next of steps) engine = await step(engine, next);
  return engine;
}
