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

/** Whether the big number counts the money in this account. */
export const isSpending = (a: Pick<Account, "type" | "forSpending">) =>
  a.type !== "credit" && a.forSpending !== false;

/** The spending account used last, or the first one when none was used yet. */
export function usualAccount(
  accounts: Account[],
  transactions: Pick<Transaction, "accountId">[],
): string | null {
  const spending = accounts.filter(isSpending);
  const last = transactions.find((t) =>
    spending.some((a) => a.id === t.accountId),
  )?.accountId;
  return last ?? spending[0]?.id ?? null;
}
