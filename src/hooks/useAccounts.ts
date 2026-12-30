"use client";

import { useCollection } from "@/hooks/useCollection";
import type { Account } from "@/lib/types";

export type AccountInput = Omit<Account, "id">;

export function useAccounts() {
  const { items, ...rest } = useCollection<Account>({
    table: "accounts",
    noun: { one: "Account", many: "accounts" },
  });
  return { accounts: items, ...rest };
}
