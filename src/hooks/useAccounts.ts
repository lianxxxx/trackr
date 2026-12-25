"use client";

import { useCollection } from "@/hooks/useCollection";
import type { Account, AccountType } from "@/lib/types";

export type AccountInput = Omit<Account, "id">;

export function useAccounts() {
  const { items, ...rest } = useCollection<Account, AccountInput>({
    table: "accounts",
    noun: { one: "Account", many: "accounts" },
    orderBy: "created_at",
    fromRow: (row) => ({
      id: String(row.id),
      name: String(row.name),
      type: row.type as AccountType,
      balance: Number(row.balance),
    }),
    toRow: (account) => ({ ...account }),
  });
  return { accounts: items, ...rest };
}
