"use client";

import { useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { StoreContext } from "@/context/StoreContext";
import { liveStore } from "@/lib/liveStore";

export function LiveStoreProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const value = useMemo(
    () => ({ store: liveStore(user.id), demo: false }),
    [user.id],
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
