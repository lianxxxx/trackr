"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { useStore } from "@/context/StoreContext";
import { settings as map } from "@/lib/rows";

/** The payday and the money set aside. Null until the first time setup. */
export function useMoneySettings() {
  const { user } = useAuth();
  const { store } = useStore();
  const query = useQuery({
    queryKey: ["money_settings", user.id],
    queryFn: async () => {
      const row = await store.loadSettings();
      return row ? map.fromRow(row) : null;
    },
  });
  return {
    settings: query.data ?? null,
    loading: query.isPending,
    failed: query.isError && query.data === undefined,
    retry: () => void query.refetch(),
  };
}
