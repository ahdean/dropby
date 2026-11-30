"use client";

import { useSyncExternalStore } from "react";

/** The time, every couple of seconds (0 on the server), so things that fill up or rest show it. */
const subscribeTick = (onTick: () => void) => {
  const id = window.setInterval(onTick, 2000);
  return () => window.clearInterval(id);
};
const tick = () => Math.floor(Date.now() / 2000) * 2000;

export function useNow(): number {
  return useSyncExternalStore(subscribeTick, tick, () => 0);
}
