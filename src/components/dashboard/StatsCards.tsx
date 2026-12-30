import { TbTrendingDown, TbTrendingUp, TbWallet } from "react-icons/tb";
import IconTile from "@/components/ui/IconTile";
import { monthKey, shiftMonth } from "@/lib/dates";
import { formatPeso, sumPesos } from "@/lib/money";
import { inMonth, percentChange, totals } from "@/lib/stats";
import { card, muted } from "@/lib/styles";
import type { Account, Transaction } from "@/lib/types";

const amountText = "text-3xl font-semibold tracking-tight wrap-anywhere";

function MonthCard({
  label,
  current,
  previous,
}: {
  label: string;
  current: number;
  previous: number;
}) {
  const change = percentChange(current, previous);
  const Icon = (change ?? 0) < 0 ? TbTrendingDown : TbTrendingUp;
  return (
    <div className={`${card} p-6`}>
      <div className="flex items-center justify-between mb-3">
        <h2 className={`text-sm ${muted}`}>{label}</h2>
        <IconTile>
          <Icon size={18} />
        </IconTile>
      </div>
      <p className={amountText}>{formatPeso(current)}</p>
      <p className={`text-xs mt-1 ${muted}`}>
        {change === null
          ? "Nothing to compare from last month"
          : change === 0
            ? "Same as last month"
            : `${Math.abs(change)}% ${change > 0 ? "more" : "less"} than last month`}
      </p>
    </div>
  );
}

export default function StatsCards({
  transactions,
  accounts,
  today,
}: {
  transactions: Transaction[];
  accounts: Account[];
  today: string;
}) {
  const thisMonth = monthKey(today);
  const current = totals(inMonth(transactions, thisMonth).filter((t) => t.date <= today));
  const previous = totals(inMonth(transactions, shiftMonth(thisMonth, -1)));

  // With accounts, this matches the total on the Accounts page. Without any,
  // the best guess is everything in minus everything out.
  const hasAccounts = accounts.length > 0;
  const balance = hasAccounts
    ? sumPesos(accounts.map((a) => a.balance))
    : totals(transactions).net;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="bg-brand rounded-2xl p-6 text-white">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm">Total balance</h2>
          <span
            aria-hidden
            className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center"
          >
            <TbWallet size={18} />
          </span>
        </div>
        <p className={amountText}>{formatPeso(balance)}</p>
        <p className="text-xs mt-1">
          {hasAccounts
            ? `Across ${accounts.length} ${accounts.length === 1 ? "account" : "accounts"}`
            : "All income minus all expenses"}
        </p>
      </div>
      <MonthCard
        label="Income this month"
        current={current.income}
        previous={previous.income}
      />
      <MonthCard
        label="Expenses this month"
        current={current.expenses}
        previous={previous.expenses}
      />
    </div>
  );
}
