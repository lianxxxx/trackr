"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { useStore } from "@/context/StoreContext";
import { settings as map } from "@/lib/rows";
import type { MoneySettings } from "@/lib/types";

/** The payday and the money set aside. Null until the first time setup. */
export function useMoneySettings() {
  const { user } = useAuth();
  const { store } = useStore();
  const queryClient = useQueryClient();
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
    save: async (next: MoneySettings) => {
      await store.saveSettings(map.toRow(next));
      await queryClient.invalidateQueries();
    },
  };
}
