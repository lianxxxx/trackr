"use client";

import { TbChartDonut } from "react-icons/tb";
import { Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { tooltipStyle } from "@/components/dashboard/chartTooltip";
import EmptyState from "@/components/ui/EmptyState";
import { useCopy } from "@/hooks/useCopy";
import { monthKey, todayISO } from "@/lib/dates";
import { formatPeso } from "@/lib/money";
import { inMonth, spendingByCategory, totals } from "@/lib/stats";
import { card, muted } from "@/lib/styles";
import type { Transaction } from "@/lib/types";

const COLORS = [
  "#1e40af",
  "#3b82f6",
  "#60a5fa",
  "#93c5fd",
  "#bfdbfe",
  "#94a3b8",
];

export default function SpendingBreakdown({
  transactions,
}: {
  transactions: Transaction[];
}) {
  const t = useCopy().home;
  const today = todayISO();
  const thisMonth = inMonth(transactions, monthKey(today)).filter((t) => t.date <= today);
  const total = totals(thisMonth).expenses;
  const data = spendingByCategory(thisMonth, COLORS.length).map((c, i) => ({
    ...c,
    fill: COLORS[i],
  }));

  return (
    <section className={`${card} p-6 min-w-0`}>
      <h2 className="font-serif text-xl">{t.breakdown}</h2>
      <p className={`text-xs mb-6 ${muted}`}>{t.breakdownRange}</p>
      {data.length === 0 ? (
        <EmptyState
          icon={<TbChartDonut size={40} />}
          title={t.breakdownEmpty}
          description={t.breakdownEmptyHint}
        />
      ) : (
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="w-full sm:w-1/2">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={62}
                  outerRadius={95}
                  paddingAngle={data.length > 1 ? 2 : 0}
                  stroke="none"
                  isAnimationActive={false}
                />
                <Tooltip
                  {...tooltipStyle}
                  formatter={(value) => formatPeso(Number(value))}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="w-full sm:w-1/2 flex flex-col gap-2.5">
            {data.map((c) => (
              <li key={c.name} className="flex flex-wrap items-center gap-x-2.5 text-sm">
                <span
                  aria-hidden
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ background: c.fill }}
                />
                <span className="flex-1 basis-18 wrap-anywhere">
                  {c.name}
                </span>
                <span className="tabular-nums">{formatPeso(c.value)}</span>
                <span className={`w-9 text-right text-xs tabular-nums ${muted}`}>
                  {Math.round((c.value / total) * 100)}%
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
