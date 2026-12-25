// The running network, as the screens hold it. The engine lives in a worker; this keeps the view
// it last sent, passes on what the member does, saves the seed and steps that rebuild the world,
// and lets a day of the cycle go by every twenty seconds while the page is in front.
import { useEffect, useSyncExternalStore } from 'react';
import type { Step } from '../network/engine.ts';
import type { Page, PageAsk, PageName } from '../network/select/pages.ts';
import type { Trace } from '../network/select/trace.ts';
import type { View } from '../network/select/view.ts';
import type { Ask, Save, Tell } from '../network/worker.ts';
import { asides, resetAsides } from './asides.ts';

export type { Page, PageAsk, Step, Trace, View };

interface Live {
  view: View | null;
  /** The worker could not start: a browser without module workers, or one that blocks them. */
  failed: boolean;
  /** Days are going by on their own. */
  running: boolean;
  /** The last reading of the portal the member is looking at. */
  page: Extract<Tell, { type: 'page' }> | null;
}

// The save is the seed and the steps. A change to where the world starts makes earlier saves
// meaningless, so the key carries a version.
const SAVE = 'bluevoice.world.v2';
const DAY_MS = 20_000;

/** Opening the app with ?hold keeps it on the day it starts on, for a capture or a test. */
const held = () => new URLSearchParams(window.location.search).has('hold');

let state: Live = { view: null, failed: false, running: !held(), page: null };
let worker: Worker | null = null;
let asked = 0;
const waiting = new Map<number, (ok: boolean) => void>();
const tracing = new Map<number, (trace: Trace | null) => void>();
const listeners = new Set<() => void>();

function set(patch: Partial<Live>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

function saved(): Save | null {
  try {
    const raw = localStorage.getItem(SAVE);
    return raw ? (JSON.parse(raw) as Save) : null;
  } catch {
    return null;
  }
}

function keep(save: Save | null) {
  try {
    if (save) localStorage.setItem(SAVE, JSON.stringify(save));
    else localStorage.removeItem(SAVE);
  } catch {
    /* storage unavailable: the world starts again next visit */
  }
}

const passed = () => {
  const { passed, permits } = asides.get();
  return { passed, permits };
};
const ask = (message: Ask) => worker?.postMessage(message);

function hear({ data }: MessageEvent<Tell>) {
  if (data.type === 'trace') {
    tracing.get(data.id)?.(data.trace);
    tracing.delete(data.id);
    return;
  }
  if (data.type === 'save') return keep(data.save);
  if (data.type === 'page') return set({ page: data });
  if (data.type === 'failed') {
    waiting.forEach((resolve) => resolve(false));
    waiting.clear();
    tracing.forEach((resolve) => resolve(null));
    tracing.clear();
    console.error(`The engine stopped: ${data.reason}`);
    return set({ failed: true });
  }
  set({ view: data.view });
  // Lets a stylesheet or a test tell that the page is showing the world and not waiting for it.
  document.documentElement.dataset.world = 'ready';
  if (data.id !== undefined) {
    waiting.get(data.id)?.(data.ok);
    waiting.delete(data.id);
  }
}

/** Start the engine. Safe to call more than once. */
export function start() {
  if (worker || state.failed) return;
  try {
    worker = new Worker(new URL('../network/worker.ts', import.meta.url), { type: 'module' });
  } catch {
    return set({ failed: true });
  }
  worker.addEventListener('message', hear);
  worker.addEventListener('error', () => set({ failed: true }));
  ask({ type: 'open', save: saved(), asides: passed() });
  asides.subscribe(() => ask({ type: 'look', asides: passed() }));
  window.setInterval(() => {
    const { view, running } = state;
    if (running && !document.hidden && view && view.cycle.day < view.cycle.length)
      void take({ type: 'next-day' });
  }, DAY_MS);
}

/** Do something in the world. Resolves false when the world refused it. */
export function take(...steps: Step[]): Promise<boolean> {
  if (!worker) return Promise.resolve(false);
  // Asked while the engine is still starting, it is done as soon as the engine has started.
  const id = ++asked;
  return new Promise((resolve) => {
    waiting.set(id, resolve);
    ask({ type: 'take', id, steps, asides: passed() });
  });
}

/** What is under the surface of one card: the records, links, spaces and credits behind it. */
export function trace(subject: string): Promise<Trace | null> {
  if (!worker) return Promise.resolve(null);
  const id = ++asked;
  return new Promise((resolve) => {
    tracing.set(id, resolve);
    ask({ type: 'trace', id, subject });
  });
}

export const pauseDays = () => set({ running: false });
export const resumeDays = () => set({ running: true });

/** Go back to day 1 with nothing done. */
export function startOver() {
  keep(null);
  resetAsides();
  set({ view: null });
  ask({ type: 'open', save: null, asides: passed() });
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** The view right now, for code that has just acted and needs what came of it. */
export const peek = () => state.view;

export const useLive = () => useSyncExternalStore(subscribe, () => state);
/** The member's Blueprint DNA role. Until the engine has started it is the role every member begins with. */
export const useRole = (): View['member']['role'] => useLive().view?.member.role ?? 'Connector';
/** What the screens show, or nothing while the engine is starting. */
export const useView = () => useLive().view;

/**
 * What one portal shows, kept up with the world while the portal is open. The last reading of the
 * same portal stands while a new one is on its way, so nothing blinks as the member types.
 */
export function usePage<Ask extends PageAsk>(wanted: Ask): Page<Ask['name']> | undefined {
  const { page } = useLive();
  const key = JSON.stringify(wanted);
  useEffect(() => {
    ask({ type: 'watch', page: JSON.parse(key) as PageAsk });
    return () => ask({ type: 'watch', page: null });
  }, [key]);
  const name: PageName = wanted.name;
  return page?.ask.name === name ? (page.page as Page<Ask['name']>) : undefined;
}
