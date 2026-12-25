"use client";

import { useCollection } from "@/hooks/useCollection";
import type { Goal } from "@/lib/types";

export type GoalInput = Omit<Goal, "id">;

export function useGoals() {
  const { items, ...rest } = useCollection<Goal, GoalInput>({
    table: "goals",
    noun: { one: "Goal", many: "goals" },
    orderBy: "created_at",
    fromRow: (row) => ({
      id: String(row.id),
      title: String(row.title),
      category: String(row.category),
      targetAmount: Number(row.target_amount),
      currentAmount: Number(row.current_amount),
      deadline: String(row.deadline ?? "").slice(0, 10),
    }),
    toRow: (goal) => ({
      title: goal.title,
      category: goal.category,
      target_amount: goal.targetAmount,
      current_amount: goal.currentAmount,
      deadline: goal.deadline,
    }),
  });
  return { goals: items, ...rest };
}
