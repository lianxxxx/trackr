"use client";

import { useCollection } from "@/hooks/useCollection";
import type { Goal } from "@/lib/types";

export type GoalInput = Omit<Goal, "id">;

export function useGoals() {
  const { items, ...rest } = useCollection<Goal>({
    table: "goals",
  });
  return { goals: items, ...rest };
}
