// Event-sourced store. Saved state is (seed, actions[]). The world is always
// derived by replaying actions over the generated world, so reset, replay and
// "what if you had not been here" are all the same operation.
//
// Model versions: when the rules change, old action logs can no longer be
// replayed faithfully (ids and outcomes differ). On load, a save from an older
// model keeps the visitor's profile (arrival, blueprint role, privacy settings)
// and restarts the world under the new rules, with a one-time notice.

import { useSyncExternalStore, useMemo } from 'react';
import type { World, Action } from './types.ts';
import { generateWorld } from './world/generate.ts';
import { applyAction } from './engine.ts';

export const MODEL_VERSION = 3;
const KEY = 'bluevoice.v3';
const OLD_KEYS = ['bluevoice.v2', 'bluevoice.v1'];
const DEFAULT_SEED = 2018;

interface Saved {
  v?: number;
  seed: number;
  actions: Action[];
  notice?: string | null;
}

interface State {
  seed: number;
  actions: Action[];
  world: World;
  version: number;
  notice: string | null;
}

function replay(seed: number, actions: Action[]): World {
  return actions.reduce((w, a) => applyAction(w, a), generateWorld(seed));
}

/** Keep only the parts of an old save that describe the visitor, not the old world. */
export function migrate(old: Saved | null): Saved | null {
  if (!old || !Array.isArray(old.actions)) return null;
  const keep = old.actions.filter(
    (a) => a.type === 'arrive' || a.type === 'set-archetype' || a.type === 'set-permission',
  );
  return {
    v: MODEL_VERSION,
    seed: old.seed ?? DEFAULT_SEED,
    actions: keep,
    notice: keep.some((a) => a.type === 'arrive')
      ? 'The simulation now models the cooperative economy: seasons, running costs, Community Credits and the Cooperation Fund. Your profile and privacy settings were kept; the world restarted at week 1 under the new rules.'
      : null,
  };
}

function readSaved(): Saved | null {
  if (typeof localStorage === 'undefined') return null;
  const raw = localStorage.getItem(KEY);
  if (raw) return JSON.parse(raw) as Saved;
  for (const k of OLD_KEYS) {
    const old = localStorage.getItem(k);
    if (!old) continue;
    let migrated: Saved | null = null;
    try {
      migrated = migrate(JSON.parse(old) as Saved);
    } catch {
      migrated = null;
    }
    for (const kk of OLD_KEYS) localStorage.removeItem(kk);
    if (migrated) localStorage.setItem(KEY, JSON.stringify(migrated));
    return migrated;
  }
  return null;
}

function load(): State {
  let saved: Saved | null = null;
  try {
    saved = readSaved();
  } catch {
    saved = null;
  }
  const seed = saved?.seed ?? DEFAULT_SEED;
  const actions = Array.isArray(saved?.actions) ? saved!.actions : [];
  try {
    return { seed, actions, world: replay(seed, actions), version: 0, notice: saved?.notice ?? null };
  } catch {
    return { seed: DEFAULT_SEED, actions: [], world: generateWorld(DEFAULT_SEED), version: 0, notice: null };
  }
}

let state: State = load();
const listeners = new Set<() => void>();

function persist() {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        v: MODEL_VERSION,
        seed: state.seed,
        actions: state.actions,
        notice: state.notice,
      } satisfies Saved),
    );
  } catch {
    /* storage unavailable: the session still works in memory */
  }
}

function emit() {
  for (const l of listeners) l();
}

/** Actions that only exist inside the futures lab and must never enter the saved world. */
const LAB_ONLY = new Set(['set-policy', 'force-draft']);

export function dispatch(action: Action): boolean {
  if (LAB_ONLY.has(action.type)) return false;
  const next = applyAction(state.world, action);
  if (next === state.world) return false;
  state = { ...state, world: next, actions: [...state.actions, action], version: state.version + 1 };
  persist();
  emit();
  return true;
}

export function dismissNotice() {
  state = { ...state, notice: null, version: state.version + 1 };
  persist();
  emit();
}

export function resetWorld(seed: number = state.seed) {
  state = { seed, actions: [], world: generateWorld(seed), version: state.version + 1, notice: null };
  persist();
  emit();
}

export function newSeed() {
  resetWorld(Math.floor(Math.random() * 1e9) >>> 0 || 1);
}

/** Actions that do not contribute anything: the world as it would be if the player had only arrived and watched. */
export const PASSIVE = new Set([
  'arrive',
  'advance-week',
  'set-archetype',
  'set-permission',
  'post',
  'withdraw-posting',
]);

export function counterfactual(from = state): World | null {
  if (!from.world.player) return null;
  return replay(
    from.seed,
    from.actions.filter((a) => PASSIVE.has(a.type)),
  );
}

export function dispatchMany(actions: Action[]): number {
  let world = state.world;
  const applied: Action[] = [];
  for (const a of actions) {
    if (LAB_ONLY.has(a.type)) continue;
    const next = applyAction(world, a);
    if (next !== world) {
      world = next;
      applied.push(a);
    }
  }
  if (!applied.length) return 0;
  state = { ...state, world, actions: [...state.actions, ...applied], version: state.version + 1 };
  persist();
  emit();
  return applied.length;
}

export function getState() {
  return state;
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useWorld(): World {
  return useSyncExternalStore(
    subscribe,
    () => state.world,
    () => state.world,
  );
}

export function useSim() {
  const s = useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
  return useMemo(
    () => ({
      world: s.world,
      seed: s.seed,
      actions: s.actions,
      version: s.version,
      notice: s.notice,
      dispatch,
      resetWorld,
      newSeed,
    }),
    [s],
  );
}

export function usePlayer() {
  const w = useWorld();
  const me = w.player ? w.people.find((p) => p.id === w.player!.personId) : undefined;
  return { world: w, me, player: w.player };
}

export function useCounterfactual(): World | null {
  const s = useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
  return useMemo(() => counterfactual(s), [s]);
}
