"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** False on the server and first render, true after. For theme-aware UI. */
export function useMounted(): boolean {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}
