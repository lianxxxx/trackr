"use client";

import { useMemo } from "react";
import { useAccounts } from "@/hooks/useAccounts";
import { useBills } from "@/hooks/useBills";
import { useMoneySettings } from "@/hooks/useMoneySettings";
import { useToday } from "@/hooks/useToday";
import { useTransactions } from "@/hooks/useTransactions";
import { homeFrom } from "@/lib/home";

/** Everything the home screen needs, loaded and worked out. */
export function useHome() {
  const today = useToday();
  const transactions = useTransactions();
  const accounts = useAccounts();
  const bills = useBills();
  const money = useMoneySettings();
  const all = [transactions, accounts, bills, money];
  const failed = all.some((q) => q.failed);
  const loading = all.some((q) => q.loading);

  const home = useMemo(
    () =>
      loading || failed
        ? null
        : homeFrom({
            accounts: accounts.accounts,
            transactions: transactions.transactions,
            bills: bills.bills,
            settings: money.settings,
            today,
          }),
    [loading, failed, accounts.accounts, transactions.transactions, bills.bills, money.settings, today],
  );
  return {
    home,
    today,
    failed,
    retry: () => all.forEach((q) => q.failed && q.retry()),
    accounts: accounts.accounts,
    transactions: transactions.transactions,
    bills: bills.bills,
    settings: money.settings,
  };
}
