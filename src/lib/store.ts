import { useSyncExternalStore } from 'react';

/** Tiny global store (no extra dependency). */
export function createStore<T>(initial: T) {
  let state = initial;
  const subs = new Set<() => void>();
  return {
    get: () => state,
    set: (p: Partial<T> | ((s: T) => Partial<T>)) => {
      state = { ...state, ...(typeof p === 'function' ? p(state) : p) };
      subs.forEach((f) => f());
    },
    use: <S,>(sel: (s: T) => S): S => useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => sel(state)),
  };
}

/** UI preferences kept in localStorage (not wardrobe data). */
export function pref<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem('wd:' + key); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
}
export function setPref(key: string, v: unknown) { try { localStorage.setItem('wd:' + key, JSON.stringify(v)); } catch { /* ignore */ } }
