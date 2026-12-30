"use client";

import { createContext, useContext } from "react";
import type { Outbox } from "@/lib/outbox";
import type { Store } from "@/lib/store";

interface StoreValue {
  store: Store;
  outbox: Outbox;
  demo: boolean;
}

export const StoreContext = createContext<StoreValue | null>(null);

export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore must be used within a store provider");
  return value;
}

/** Turns "/transactions" into "/demo/transactions" while in the demo. */
export function useAppHref(): (path: string) => string {
  const { demo } = useStore();
  if (!demo) return (path) => path;
  return (path) => (path === "/dashboard" ? "/demo" : `/demo${path}`);
}
