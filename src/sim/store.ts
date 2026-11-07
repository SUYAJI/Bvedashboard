// Event-sourced store. Saved state is (seed, actions[]). The world is always
// derived by replaying actions over the generated world, so reset, replay and
// "what if you had not been here" are all the same operation.

import { useSyncExternalStore, useMemo } from 'react';
import type { World, Action } from './types.ts';
import { generateWorld } from './world/generate.ts';
import { applyAction } from './engine.ts';

const KEY = 'bluevoice.v2';
const OLD_KEYS = ['bluevoice.v1'];
const DEFAULT_SEED = 2018;

interface Saved {
  seed: number;
  actions: Action[];
}

interface State {
  seed: number;
  actions: Action[];
  world: World;
  /** Incremented on every change so selectors can memoise cheaply. */
  version: number;
}

function replay(seed: number, actions: Action[]): World {
  return actions.reduce((w, a) => applyAction(w, a), generateWorld(seed));
}

function load(): State {
  let saved: Saved | null = null;
  try {
    for (const k of OLD_KEYS) if (typeof localStorage !== 'undefined' && localStorage.getItem(k)) localStorage.removeItem(k);
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null;
    if (raw) saved = JSON.parse(raw) as Saved;
  } catch {
    saved = null;
  }
  const seed = saved?.seed ?? DEFAULT_SEED;
  const actions = Array.isArray(saved?.actions) ? saved!.actions : [];
  try {
    return { seed, actions, world: replay(seed, actions), version: 0 };
  } catch {
    return { seed: DEFAULT_SEED, actions: [], world: generateWorld(DEFAULT_SEED), version: 0 };
  }
}

let state: State = load();
const listeners = new Set<() => void>();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ seed: state.seed, actions: state.actions } satisfies Saved));
  } catch {
    /* storage unavailable: the session still works in memory */
  }
}

function emit() {
  for (const l of listeners) l();
}

export function dispatch(action: Action): boolean {
  const next = applyAction(state.world, action);
  if (next === state.world) return false; // rejected by the reducer
  state = { ...state, world: next, actions: [...state.actions, action], version: state.version + 1 };
  persist();
  emit();
  return true;
}

export function resetWorld(seed: number = state.seed) {
  state = { seed, actions: [], world: generateWorld(seed), version: state.version + 1 };
  persist();
  emit();
}

export function newSeed() {
  resetWorld((Math.floor(Math.random() * 1e9) >>> 0) || 1);
}

/** The world as it would be if the player had only arrived and watched. */
export function counterfactual(): World | null {
  if (!state.world.player) return null;
  const passive = state.actions.filter((a) => a.type === 'arrive' || a.type === 'advance-week' || a.type === 'set-archetype' || a.type === 'set-permission' || a.type === 'post' || a.type === 'withdraw-posting');
  return replay(state.seed, passive);
}

/** Dispatch several actions as one change (e.g. advancing four weeks). */
export function dispatchMany(actions: Action[]): number {
  let world = state.world;
  const applied: Action[] = [];
  for (const a of actions) {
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
  return useSyncExternalStore(subscribe, () => state.world, () => state.world);
}

export function useSim() {
  const s = useSyncExternalStore(subscribe, () => state, () => state);
  return useMemo(() => ({ world: s.world, seed: s.seed, actions: s.actions, version: s.version, dispatch, resetWorld, newSeed }), [s]);
}

export function usePlayer() {
  const w = useWorld();
  const me = w.player ? w.people.find((p) => p.id === w.player!.personId) : undefined;
  return { world: w, me, player: w.player };
}

export function useCounterfactual(): World | null {
  const s = useSyncExternalStore(subscribe, () => state, () => state);
  return useMemo(() => counterfactual(), [s.version]);
}
