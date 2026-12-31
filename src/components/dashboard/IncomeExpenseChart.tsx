"use client";

import { RiBarChartBoxAiLine } from "react-icons/ri";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { tooltipStyle } from "@/components/dashboard/chartTooltip";
import EmptyState from "@/components/ui/EmptyState";
import { useCopy } from "@/hooks/useCopy";
import { monthLabel, todayISO } from "@/lib/dates";
import { formatPeso, formatPesoShort } from "@/lib/money";
import { monthlySeries } from "@/lib/stats";
import { card, muted } from "@/lib/styles";
import type { Transaction } from "@/lib/types";

const axis = {
  tick: { fontSize: 12, fill: "var(--chart-muted)" },
  axisLine: false,
  tickLine: false,
};

export default function IncomeExpenseChart({
  transactions,
}: {
  transactions: Transaction[];
}) {
  const t = useCopy().home;
  const today = todayISO();
  const data = monthlySeries(transactions.filter((t) => t.date <= today));
  const isEmpty = data.every((m) => m.income === 0 && m.expenses === 0);

  return (
    <section className={`${card} p-6 min-w-0`}>
      <h2 className="font-serif text-xl">{t.chart}</h2>
      <p className={`text-xs mb-6 ${muted}`}>{t.chartRange}</p>
      {isEmpty ? (
        <EmptyState
          icon={<RiBarChartBoxAiLine size={40} />}
          title={t.chartEmpty}
          description={t.chartEmptyHint}
        />
      ) : (
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={data} barGap={4}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--chart-line)"
              vertical={false}
            />
            <XAxis
              dataKey="key"
              tickFormatter={(key: string) => monthLabel(key).split(" ")[0]}
              {...axis}
            />
            <YAxis width={52} tickFormatter={formatPesoShort} {...axis} />
            <Tooltip
              {...tooltipStyle}
              cursor={{ fill: "var(--chart-line)", opacity: 0.4 }}
              labelFormatter={(key) => monthLabel(String(key))}
              formatter={(value) => formatPeso(Number(value))}
            />
            <Legend
              itemSorter={null}
              wrapperStyle={{ fontSize: 12, paddingTop: 16 }}
              formatter={(value) => (
                <span style={{ color: "var(--chart-muted)" }}>{value}</span>
              )}
            />
            <Bar
              dataKey="income"
              isAnimationActive={false}
              name={t.chartIncome}
              fill="var(--chart-income)"
              radius={[6, 6, 0, 0]}
            />
            <Bar
              dataKey="expenses"
              isAnimationActive={false}
              name={t.chartExpenses}
              fill="var(--chart-expense)"
              radius={[6, 6, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      )}
    </section>
  );
}
