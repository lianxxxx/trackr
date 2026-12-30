import { TbTrendingDown, TbTrendingUp } from "react-icons/tb";
import IconTile from "@/components/ui/IconTile";
import { shiftMonth, monthKey } from "@/lib/dates";
import { formatPeso } from "@/lib/money";
import { inMonth, percentChange, totals } from "@/lib/stats";
import { card, muted } from "@/lib/styles";
import type { Transaction } from "@/lib/types";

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
    <section className={`${card} min-w-0 p-4 sm:p-6`}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className={`min-w-0 text-sm ${muted}`}>{label}</h2>
        <IconTile>
          <Icon size={18} />
        </IconTile>
      </div>
      <p className="text-xl font-semibold tracking-tight wrap-anywhere sm:text-3xl">
        {formatPeso(current)}
      </p>
      <p className={`mt-1 text-xs ${muted}`}>
        {change === null
          ? "Nothing to compare from last month"
          : change === 0
            ? "Same as last month"
            : `${Math.abs(change)}% ${change > 0 ? "more" : "less"} than last month`}
      </p>
    </section>
  );
}

/** Money in and out this month, next to all of last month. */
export default function StatsCards({
  transactions,
  today,
}: {
  transactions: Transaction[];
  today: string;
}) {
  const month = monthKey(today);
  const current = totals(inMonth(transactions, month).filter((t) => t.date <= today));
  const previous = totals(inMonth(transactions, shiftMonth(month, -1)));
  return (
    <>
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
    </>
  );
}
