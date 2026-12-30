"use client";

import { createContext, useContext, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { liveStore } from "@/lib/liveStore";
import type { Store } from "@/lib/store";

interface StoreValue {
  store: Store;
  demo: boolean;
}

export const StoreContext = createContext<StoreValue | null>(null);

export function LiveStoreProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const value = useMemo(
    () => ({ store: liveStore(user.id), demo: false }),
    [user.id],
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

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
