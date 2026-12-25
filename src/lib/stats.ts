import { monthKey, monthLabel, shiftMonth, todayISO } from "@/lib/dates";
import { sumPesos } from "@/lib/money";
import type { Transaction } from "@/lib/types";

type Entry = Pick<Transaction, "amount" | "type" | "category" | "date">;

export interface Totals {
  income: number;
  expenses: number;
  net: number;
}

export function totals(entries: Entry[]): Totals {
  const of = (type: Entry["type"]) =>
    sumPesos(entries.filter((t) => t.type === type).map((t) => t.amount));
  const income = of("income");
  const expenses = of("expense");
  return { income, expenses, net: sumPesos([income, -expenses]) };
}

export function inMonth<T extends Entry>(entries: T[], key: string): T[] {
  return entries.filter((t) => monthKey(t.date) === key);
}

/** Percent change, or null when there is nothing to compare against. */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) / Math.abs(previous)) * 100);
}

export interface MonthPoint {
  key: string;
  month: string;
  income: number;
  expenses: number;
}

/** The last `count` months, oldest first. Months with no entries show as 0. */
export function monthlySeries(
  entries: Entry[],
  count = 6,
  today: string = todayISO(),
): MonthPoint[] {
  const current = monthKey(today);
  return Array.from({ length: count }, (_, i) => {
    const key = shiftMonth(current, i - count + 1);
    const { income, expenses } = totals(inMonth(entries, key));
    return { key, month: monthLabel(key), income, expenses };
  });
}

export interface CategoryTotal {
  name: string;
  value: number;
}

/** Expenses per category, biggest first. Small ones past `max` are grouped. */
export function spendingByCategory(
  entries: Entry[],
  max = Infinity,
): CategoryTotal[] {
  const groups = new Map<string, number[]>();
  for (const t of entries) {
    if (t.type !== "expense") continue;
    groups.set(t.category, [...(groups.get(t.category) ?? []), t.amount]);
  }
  const sorted = [...groups]
    .map(([name, amounts]) => ({ name, value: sumPesos(amounts) }))
    .sort((a, b) => b.value - a.value);
  if (sorted.length <= max) return sorted;
  const rest = sorted.slice(max - 1);
  return [
    ...sorted.slice(0, max - 1),
    { name: "Everything else", value: sumPesos(rest.map((c) => c.value)) },
  ];
}
