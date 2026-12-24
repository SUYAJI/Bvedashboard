// The engine a visitor runs: the world, the network said from it, and the day it is. Everything is
// rebuilt from a seed and the list of steps taken, so the same visit always gives the same world.
import { applyAction } from '../sim/engine.ts';
import { openRequirements } from '../sim/projects.ts';
import type { Action, World } from '../sim/types.ts';
import { generateWorld } from '../sim/world/generate.ts';
import { MEMBER_NEIGHBORHOOD } from '../sim/world/roster.ts';
import { firstDayOf, START_DAY, weekOf } from './cycle.ts';
import { keyringFor } from './keys.ts';
import { extend, type Network } from './network.ts';

const DEFAULT_SEED = 2018;

/** Something the member does, or the passing of a day. */
export type Step = Action | { type: 'next-day' };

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

/** Take one step. A step the world refuses leaves the engine as it was. */
export async function step(engine: Engine, next: Step): Promise<Engine> {
  let { world, today } = engine;
  if (next.type === 'next-day') {
    today += 1;
    if (weekOf(today) > world.week) world = applyAction(world, { type: 'advance-week' });
  } else {
    world = applyAction(world, next);
    if (world === engine.world) return engine;
  }
  const network = await extend(engine.network, world, today, keyringFor(engine.seed));
  return { ...engine, steps: [...engine.steps, next], today, world, network };
}

/** The engine a seed and a list of steps lead to. */
export async function replay(seed: number, steps: Step[]): Promise<Engine> {
  let engine = await startEngine(seed);
  for (const next of steps) engine = await step(engine, next);
  return engine;
}
