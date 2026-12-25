"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { monthKey, todayISO } from "@/lib/dates";
import { insightSchema, type InsightData } from "@/lib/insights";
import { supabase } from "@/lib/supabase";

export interface InsightEntry {
  id: string;
  createdAt: string;
  data: InsightData;
}

/** This month's saved insights, plus the action that makes a new one. */
export function useInsights() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const queryKey = ["insights", user.id];

  const history = useQuery({
    queryKey,
    queryFn: async (): Promise<InsightEntry[]> => {
      const startOfMonth = new Date(
        `${monthKey(todayISO())}-01T00:00:00+08:00`,
      );
      const { data, error } = await supabase
        .from("insights")
        .select("id, created_at, data")
        .eq("user_id", user.id)
        .gte("created_at", startOfMonth.toISOString())
        .order("created_at", { ascending: false });
      if (error) throw error;
      // Older rows were saved without checks. Skip any that would not render.
      return data.flatMap((row) => {
        const parsed = insightSchema.safeParse(row.data);
        return parsed.success
          ? [{ id: row.id, createdAt: row.created_at, data: parsed.data }]
          : [];
      });
    },
  });

  const generate = useMutation({
    mutationFn: async (): Promise<InsightEntry> => {
      const { data } = await supabase.auth.getSession();
      const response = await fetch("/api/insights", {
        method: "POST",
        headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}` },
      }).catch(() => {
        throw new Error("Can't reach Trackr. Check your internet and try again.");
      });
      const body = await response.json().catch(() => null);
      if (!response.ok || !body?.insight) {
        throw new Error(
          body?.error ?? "Couldn't make your insights. Please try again.",
        );
      }
      return body.insight;
    },
    onSuccess: (entry) =>
      queryClient.setQueryData<InsightEntry[]>(queryKey, (old = []) => [
        entry,
        ...old,
      ]),
  });

  return { history, generate };
}
