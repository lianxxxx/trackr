"use client";

import { useCollection } from "@/hooks/useCollection";
import type { Transaction, TransactionType } from "@/lib/types";

export type TransactionInput = Omit<Transaction, "id">;

export function useTransactions() {
  const { items, ...rest } = useCollection<Transaction, TransactionInput>({
    table: "transactions",
    noun: { one: "Transaction", many: "transactions" },
    orderBy: "date",
    // Newest day first, and within a day the last one added first.
    sort: (rows) =>
      rows.sort(
        (a, b) =>
          String(b.date).localeCompare(String(a.date)) ||
          String(b.created_at).localeCompare(String(a.created_at)),
      ),
    fromRow: (row) => ({
      id: String(row.id),
      title: String(row.title),
      amount: Number(row.amount),
      type: row.type as TransactionType,
      category: String(row.category),
      date: String(row.date).slice(0, 10),
      note: String(row.note ?? ""),
      accountId: (row.account_id as string | null) ?? null,
    }),
    toRow: ({ accountId, ...fields }) => ({ ...fields, account_id: accountId }),
  });
  return { transactions: items, ...rest };
}
