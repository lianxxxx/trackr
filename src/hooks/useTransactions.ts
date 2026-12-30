"use client";

import { useCollection } from "@/hooks/useCollection";
import type { Transaction } from "@/lib/types";

export type TransactionInput = Omit<Transaction, "id">;

export function useTransactions() {
  const { items, ...rest } = useCollection<Transaction>({
    table: "transactions",
    noun: { one: "Transaction", many: "transactions" },
    // Newest day first, and within a day the last one added first.
    sort: (rows) =>
      rows.sort(
        (a, b) =>
          String(b.date).localeCompare(String(a.date)) ||
          String(b.created_at).localeCompare(String(a.created_at)),
      ),
  });
  return { transactions: items, ...rest };
}
