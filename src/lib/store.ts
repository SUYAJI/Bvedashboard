// A small external store with optional localStorage persistence, read through useSyncExternalStore.
import { useSyncExternalStore } from 'react';

export interface Store<T> {
  get(): T;
  set(next: T | ((prev: T) => T)): void;
  subscribe(listener: () => void): () => void;
}

export function createStore<T>(initial: T, key?: string): Store<T> {
  let state = initial;
  if (key) {
    try {
      const saved = localStorage.getItem(key);
      if (saved) state = { ...initial, ...(JSON.parse(saved) as Partial<T>) };
    } catch {
      /* storage unavailable or corrupt: start from the initial state */
    }
  }
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    set(next) {
      state = typeof next === 'function' ? (next as (prev: T) => T)(state) : next;
      if (key) {
        try {
          localStorage.setItem(key, JSON.stringify(state));
        } catch {
          /* storage unavailable */
        }
      }
      listeners.forEach((l) => l());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

export function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}
