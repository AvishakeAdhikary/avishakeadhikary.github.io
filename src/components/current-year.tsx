"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * The visitor's current year. Static pages are built once, so a year computed at build time goes
 * stale on 1 January; this renders the build year in HTML and the real year after hydration
 * (useSyncExternalStore switches snapshots without a hydration mismatch).
 */
export function CurrentYear({ built }: { built: number }) {
  return <>{useSyncExternalStore(subscribe, () => new Date().getFullYear(), () => built)}</>;
}
