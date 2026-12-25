// What the screens remember between visits that is not part of the world: what the member lets
// Blue read, what Blue said that they kept, the suggestions they passed on, and the series on
// their list.
import { createStore, useStore } from '../lib/store.ts';

export interface Asides {
  /** What the member lets Blue read. */
  permits: { offers: boolean; schedule: boolean; credits: boolean };
  /** Things Blue said that the member chose to keep. */
  insights: string[];
  /** Ids of the suggestions the member passed on, so Blue does not bring them up again. */
  passed: string[];
  /** Ids of the series the member put on their list. */
  saved: string[];
}

const INITIAL: Asides = {
  permits: { offers: true, schedule: true, credits: true },
  insights: [],
  passed: [],
  saved: [],
};

export const asides = createStore<Asides>(INITIAL, 'bluevoice.asides.v1');
export const useAsides = () => useStore(asides);

export function togglePermit(key: keyof Asides['permits']) {
  asides.set((a) => ({ ...a, permits: { ...a.permits, [key]: !a.permits[key] } }));
}

export function saveInsight(text: string) {
  asides.set((a) => (a.insights.includes(text) ? a : { ...a, insights: [text, ...a.insights].slice(0, 6) }));
}

export function pass(id: string) {
  asides.set((a) => (a.passed.includes(id) ? a : { ...a, passed: [...a.passed, id] }));
}

export function toggleSaved(id: string) {
  asides.set((a) => ({
    ...a,
    saved: a.saved.includes(id) ? a.saved.filter((s) => s !== id) : [...a.saved, id],
  }));
}

export const resetAsides = () => asides.set(INITIAL);
