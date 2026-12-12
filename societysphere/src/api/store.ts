import { useSyncExternalStore } from "react";

/**
 * A tiny reactive store. Every page reads from the same store, so approving a visitor on the
 * Visitors page changes the counts on the Overview page instantly.
 * Later the api functions will fetch from Express and write the result here; pages will not change.
 */
export type Store<T> = {
  get: () => T;
  set: (next: T | ((prev: T) => T)) => void;
  subscribe: (listener: () => void) => () => void;
};

export function createStore<T>(initial: T): Store<T> {
  let state = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    set: (next) => {
      state = typeof next === "function" ? (next as (p: T) => T)(state) : next;
      listeners.forEach((l) => l());
    },
    subscribe: (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

export function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}

let counter = 1000;
export const newId = (prefix: string) => `${prefix}-${++counter}`;
