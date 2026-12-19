// Frames: one real world per week, so playback can read every week's records
// (flows, journal, ledger, log, output) from the world that produced them.
// Nothing is interpolated or invented between frames; a frame is the engine's
// own state after that week.
import type { World, Action } from '../sim/types.ts';
import { generateWorld } from '../sim/world/generate.ts';
import { applyAction } from '../sim/engine.ts';
import { runFuture, type FutureSpec, type FutureResult } from '../sim/futures.ts';

export interface Frames {
  /** frames[i] is the world after week index frames[i].week; frames[0] is the starting world. */
  worlds: World[];
  label: string;
}

const cache = new Map<string, Frames>();

/** The world from a seed, advanced with no visitor, one frame per week. */
export function seedFrames(seed: number, weeks: number): Frames {
  const key = `seed:${seed}:${weeks}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const worlds: World[] = [];
  let w = generateWorld(seed);
  worlds.push(w);
  for (let i = 0; i < weeks; i++) {
    w = applyAction(w, { type: 'advance-week' });
    worlds.push(w);
  }
  const out = { worlds, label: `seed ${seed}` };
  cache.set(key, out);
  return out;
}

/** A visitor's own history: replay the saved actions and keep a frame at every advance-week. */
export function replayFrames(seed: number, actions: Action[]): Frames {
  const worlds: World[] = [];
  let w = generateWorld(seed);
  worlds.push(w);
  for (const a of actions) {
    w = applyAction(w, a);
    if (a.type === 'advance-week') worlds.push(w);
  }
  // The latest state may include actions after the last advance; show it as the current frame.
  if (worlds[worlds.length - 1] !== w) worlds[worlds.length - 1] = w;
  return { worlds, label: 'your world' };
}

/** A future from a base world: the same runFuture the futures lab uses, keeping a clone per week. */
export function futureFrames(
  base: World,
  spec: FutureSpec,
  weeks: number,
): { frames: Frames; result: FutureResult } {
  const worlds: World[] = [base];
  const result = runFuture(base, spec, weeks, (w) => worlds.push(structuredClone(w)));
  return { frames: { worlds, label: spec.label }, result };
}

export function frameAt(f: Frames, week: number): World | undefined {
  return f.worlds.find((w) => w.week === week);
}
