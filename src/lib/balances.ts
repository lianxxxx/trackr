import { sumPesos } from "@/lib/money";
import type { Account, Transaction } from "@/lib/types";

/** Shows what the database will do to a balance: 1 adds an entry, -1 takes it back. */
export function moveBalance(
  accounts: Account[],
  entry: Pick<Transaction, "type" | "amount" | "accountId">,
  direction: 1 | -1,
): Account[] {
  const change = (entry.type === "income" ? 1 : -1) * direction * entry.amount;
  return accounts.map((a) =>
    a.id === entry.accountId
      ? { ...a, balance: sumPesos([a.balance, change]) }
      : a,
  );
}

/** The account used last, or the first one for spending when there is none. */
export function usualAccount(
  accounts: Account[],
  transactions: Pick<Transaction, "accountId">[],
): string | null {
  const last = transactions.find((t) =>
    accounts.some((a) => a.id === t.accountId),
  )?.accountId;
  const first = accounts.find((a) => a.type !== "credit" && a.forSpending !== false);
  return last ?? first?.id ?? null;
}
