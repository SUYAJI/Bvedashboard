// Tonight's session, held once for the whole app: how far in it is, whether it is running, and
// what the member has done in it. Every screen reads the same session, so it carries on as the
// member moves between them. Opening the app with ?t=120 joins two minutes in.
import { useSyncExternalStore } from 'react';
import type { Action } from './broadcast.ts';

interface Session {
  /** Seconds elapsed while running. */
  t: number;
  running: boolean;
  actions: Action[];
}

const TICK = 250;

function startTime(): number {
  const t = Number(new URLSearchParams(window.location.search).get('t'));
  return Number.isFinite(t) && t > 0 ? t : 0;
}

let state: Session = { t: startTime(), running: true, actions: [] };
let mark = performance.now();
let timer = 0;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());

/** The time right now, to the millisecond, for stamping something the member just did. */
function now(): number {
  return state.running && !document.hidden ? state.t + (performance.now() - mark) / 1000 : state.t;
}

function tick() {
  // Time away from the tab is not counted.
  if (document.hidden) {
    mark = performance.now();
    return;
  }
  const at = performance.now();
  state = { ...state, t: state.t + (at - mark) / 1000 };
  mark = at;
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1 && state.running) {
    mark = performance.now();
    timer = window.setInterval(tick, TICK);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.clearInterval(timer);
  };
}

export const session = {
  now,
  pause() {
    if (!state.running) return;
    window.clearInterval(timer);
    state = { ...state, t: now(), running: false };
    emit();
  },
  resume() {
    if (state.running) return;
    mark = performance.now();
    state = { ...state, running: true };
    if (listeners.size > 0) timer = window.setInterval(tick, TICK);
    emit();
  },
  /** Add something the member did, or leave the list alone by returning it unchanged. */
  act(update: (actions: Action[]) => Action[]) {
    const actions = update(state.actions);
    if (actions === state.actions) return;
    state = { ...state, actions };
    emit();
  },
  /** Move to another moment of the session, keeping what the member has done. */
  seek(t: number) {
    mark = performance.now();
    state = { ...state, t: Math.max(0, t) };
    emit();
  },
  /** Start the session again from the top with nothing done. */
  restart() {
    mark = performance.now();
    state = { ...state, t: 0, actions: [] };
    session.resume();
    emit();
  },
};

export const useSession = () => useSyncExternalStore(subscribe, () => state);
