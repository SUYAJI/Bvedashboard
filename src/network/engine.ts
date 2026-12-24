// The engine a visitor runs: the world, the network said from it, and the day it is. Everything is
// rebuilt from a seed and the list of steps taken, so the same visit always gives the same world.
import { applyAction } from '../sim/engine.ts';
import { openRequirements } from '../sim/projects.ts';
import type { Action, Id, World } from '../sim/types.ts';
import { generateWorld } from '../sim/world/generate.ts';
import { MEMBER_NEIGHBORHOOD } from '../sim/world/roster.ts';
import { CYCLE_LENGTH, firstDayOf, START_DAY, weekOf } from './cycle.ts';
import { keyringFor } from './keys.ts';
import { extend, recordsOf, type Network } from './network.ts';
import { postFrom } from './say.ts';

const DEFAULT_SEED = 2018;

/**
 * Something the member does, or the passing of a day. Answering a post is two engine actions in
 * one: the member says the other half of it, and the two are agreed.
 */
export type Step =
  | Action
  | { type: 'next-day' }
  | { type: 'answer'; postingId: Id }
  /** Something the member typed: a have or a want, in their own words. */
  | { type: 'say'; kind: 'offer' | 'need'; text: string };

export interface Engine {
  seed: number;
  /** Every step taken since the start. With the seed, this is the whole save. */
  steps: Step[];
  /** The day of the cycle. */
  today: number;
  world: World;
  network: Network;
}

const KITCHEN = `pj-open-kitchen-${MEMBER_NEIGHBORHOOD}`;

/** How the member came to be here: they joined their pod on day one and took a shift at the kitchen. */
function arrival(world: World): Action[] {
  const kitchen = world.projects.find((p) => p.id === KITCHEN);
  const shifts = kitchen ? openRequirements(kitchen).filter(({ req }) => req.kind === 'crew') : [];
  const shift = shifts.find(({ req }) => req.needed - req.committed >= 3) ?? shifts[0];
  return [
    {
      type: 'arrive',
      name: 'You',
      neighborhoodId: MEMBER_NEIGHBORHOOD,
      skills: ['hosting', 'organizing', 'outreach'],
      interests: ['food', 'organizing'],
      schedule: ['weekday-eve', 'weekend'],
      hoursPerWeek: 6,
      budget: 'modest',
      holdings: {},
    },
    ...(shift
      ? [{ type: 'commit', projectId: KITCHEN, requirementId: shift.req.id, amount: 3 } satisfies Action]
      : []),
  ];
}

/** The world every visitor starts in: day 34 of the cycle, with the member a month into their pod. */
export async function startEngine(seed = DEFAULT_SEED): Promise<Engine> {
  const keyring = keyringFor(seed);
  let world = generateWorld(seed);
  let network = await extend(null, world, 0, keyring);
  world = arrival(world).reduce(applyAction, world);
  network = await extend(network, world, 1, keyring);
  for (let week = 1; week <= weekOf(START_DAY); week++) {
    world = applyAction(world, { type: 'advance-week' });
    network = await extend(network, world, Math.min(firstDayOf(week + 1) - 1, START_DAY), keyring);
  }
  return { seed, steps: [], today: START_DAY, world, network };
}

/** The member answers someone's offer or request: they say their half, and the two are agreed. */
function answer(world: World, postingId: Id): World {
  const theirs = world.postings.find((p) => p.id === postingId && p.status === 'open');
  if (!theirs || theirs.ownerId === world.player?.personId) return world;
  const said = applyAction(world, {
    type: 'post',
    kind: theirs.kind === 'need' ? 'offer' : 'need',
    resource: theirs.resource,
    category: theirs.category,
    tags: theirs.tags,
    title: theirs.title,
    quantity: theirs.quantity,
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

/** Take one step. A step the world refuses leaves the engine as it was. */
export async function step(engine: Engine, next: Step): Promise<Engine> {
  let { world, today } = engine;
  if (next.type === 'next-day') {
    if (today >= CYCLE_LENGTH) return engine;
    today += 1;
    if (weekOf(today) > world.week) world = applyAction(world, { type: 'advance-week' });
  } else {
    world =
      next.type === 'answer'
        ? answer(world, next.postingId)
        : applyAction(world, next.type === 'say' ? postFrom(next.kind, next.text) : next);
    if (world === engine.world) return engine;
  }
  // What the member has just done is said now. What the week's turn produced waits for its own day.
  const already = next.type === 'next-day' ? null : recordsOf(engine.network, engine.world);
  const network = await extend(
    engine.network,
    world,
    today,
    keyringFor(engine.seed),
    already ? (root) => !already.has(root) : undefined,
  );
  return { ...engine, steps: [...engine.steps, next], today, world, network };
}

/** The engine a seed and a list of steps lead to. */
export async function replay(seed: number | undefined, steps: Step[]): Promise<Engine> {
  let engine = await startEngine(seed);
  for (const next of steps) engine = await step(engine, next);
  return engine;
}
