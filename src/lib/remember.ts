"use client";

import { createContext, useContext, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";

/**
 * Where someone was, kept for this browser tab (sessionStorage) so that a
 * refresh comes back to the same place: the tab they were on, the event they
 * were making and what they'd typed, the house they were in. It ends with the
 * tab, and with signing out.
 */
const ROOT = "here:";
/** Whose it is: someone else signing in here doesn't see it. */
let owner = "";
export const rememberFor = (userId: string) => {
  owner = userId;
};
const at = (key: string) => `${ROOT}${owner}:${key}`;

/** What was noted under a key, if anything. */
export function recall(key: string): unknown {
  try {
    const text = window.sessionStorage.getItem(at(key));
    return text === null ? undefined : (JSON.parse(text) as unknown);
  } catch {
    return undefined;
  }
}

/** Notes something (nothing, or null, takes it away). */
export function note(key: string, value: unknown): void {
  try {
    if (value === undefined || value === null) window.sessionStorage.removeItem(at(key));
    else window.sessionStorage.setItem(at(key), JSON.stringify(value));
  } catch {
    // Not kept (private browsing, or full): a refresh then starts afresh.
  }
}

/** Forgets all of it (signing out). */
export function forgetAll(): void {
  try {
    for (const key of Object.keys(window.sessionStorage)) if (key.startsWith(ROOT)) window.sessionStorage.removeItem(key);
  } catch {
    // Nothing kept, then.
  }
}

/** Whether this page was refreshed (or gone back to), rather than opened from a link or an address. */
export function refreshed(): boolean {
  if (typeof performance === "undefined") return false;
  const [nav] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  return nav?.type === "reload" || nav?.type === "back_forward";
}

/** What the keys of everything inside belong to (one adventure, say). */
export const RememberIn = createContext("");

interface Options<T> {
  /** What was noted, made sure of (it may be from an older version): undefined starts afresh. */
  read?: (saved: unknown) => T | undefined;
  /** Forgotten when it's closed or left in the app, so only a refresh comes back to it. */
  untilClosed?: boolean;
}

/**
 * `useState` that a refresh brings back. Only for what is drawn in the
 * browser once the session is known (as all of the app's screens are): the
 * first drawing already has what was noted. Without a key it's plain state.
 */
export function useRemembered<T>(name: string | null, first: T | (() => T), { read, untilClosed = false }: Options<T> = {}): [T, Dispatch<SetStateAction<T>>] {
  const within = useContext(RememberIn);
  const key = name === null ? null : `${within}${within && "/"}${name}`;
  const [value, setValue] = useState<T>(() => {
    const saved = key === null || typeof window === "undefined" ? undefined : recall(key);
    const good = saved === undefined ? undefined : read ? read(saved) : (saved as T);
    return good === undefined ? (typeof first === "function" ? (first as () => T)() : first) : good;
  });
  useEffect(() => {
    if (key !== null) note(key, value);
  }, [key, value]);
  useEffect(() => {
    if (key === null || !untilClosed) return;
    return () => note(key, null);
  }, [key, untilClosed]);
  return [value, setValue];
}

/** One of a list, or nothing. */
export const oneOf =
  <T extends string>(list: readonly T[]) =>
  (saved: unknown): T | undefined =>
    list.find((x) => x === saved);

/** Notes something that changes all the time (where someone's standing) as the page goes away or into the background. */
export function useNoteOnLeaving(name: string, value: () => unknown): void {
  const within = useContext(RememberIn);
  const key = `${within}${within && "/"}${name}`;
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  });
  useEffect(() => {
    const save = () => note(key, latest.current());
    const onHide = () => document.visibilityState === "hidden" && save();
    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", save);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [key]);
}

/** What `useNoteOnLeaving` noted, for the first drawing after a refresh only (it's gone after that: a later visit starts as usual). */
export function useRecalled<T>(name: string, read: (saved: unknown) => T | undefined): T | undefined {
  const within = useContext(RememberIn);
  const key = `${within}${within && "/"}${name}`;
  const [value] = useState(() => {
    const saved = typeof window === "undefined" ? undefined : recall(key);
    return saved === undefined ? undefined : read(saved);
  });
  useEffect(() => note(key, null), [key]);
  return value;
}
