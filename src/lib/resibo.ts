import { categoriesFor } from "@/lib/categories";
import { copy } from "@/lib/copy";
import { formatShortDate, monthLabel, weekdayOf } from "@/lib/dates";
import { formatPeso } from "@/lib/money";
import { inMonth, spendingByCategory, totals } from "@/lib/stats";
import type { Transaction } from "@/lib/types";

const t = copy.resibo;

export interface ReceiptItem {
  name: string;
  /** The real category and how many entries. Never a title, note or account. */
  detail: string;
  amount: string;
}

export interface Receipt {
  period: string;
  items: ReceiptItem[];
  total: string;
  facts: string[];
  thanks: string[];
}

/** Whole percents that always add up to 100. */
export function percents(values: number[]): number[] {
  const sum = values.reduce((a, b) => a + b, 0);
  if (sum <= 0) return values.map(() => 0);
  const exact = values.map((v) => (v / sum) * 100);
  const floors = exact.map(Math.floor);
  const missing = 100 - floors.reduce((a, b) => a + b, 0);
  const byRest = exact
    .map((v, i) => ({ i, rest: v - floors[i] }))
    .sort((a, b) => b.rest - a.rest || a.i - b.i);
  for (const { i } of byRest.slice(0, missing)) floors[i] += 1;
  return floors;
}

/** The weekday with the most entries, or null when two days tie. */
function busiestDay(entries: Transaction[]): number | null {
  const counts = Array(7).fill(0);
  for (const e of entries) counts[weekdayOf(e.date)] += 1;
  const most = Math.max(...counts);
  return counts.filter((c) => c === most).length === 1 ? counts.indexOf(most) : null;
}

/**
 * One month as a store receipt, or null when nothing was spent. Made to be
 * shared, so amounts are left out unless asked for, and a category the user
 * typed (it could be someone's name) goes under "Other".
 */
export function resibo(
  transactions: Transaction[],
  month: string,
  today: string,
  { amounts, jokes }: { amounts: boolean; jokes: boolean },
): Receipt | null {
  const known = categoriesFor("expense");
  const spent = inMonth(transactions, month)
    .filter((e) => e.type === "expense" && e.date <= today)
    .map((e) => (known.includes(e.category) ? e : { ...e, category: "Other" }));
  if (spent.length === 0) return null;

  const groups = spendingByCategory(spent);
  const shares = percents(groups.map((g) => g.value));
  const items = groups.map((g, i) => {
    const names = t.items[g.name as keyof typeof t.items];
    const count = spent.filter((e) => e.category === g.name).length;
    return {
      // Another set of names every other month.
      name: jokes ? names[Number(month.slice(5)) % names.length] : g.name,
      detail: jokes ? `${g.name}, ${t.times(count)}` : t.times(count),
      amount: amounts ? formatPeso(g.value) : shares[i] === 0 ? "<1%" : `${shares[i]}%`,
    };
  });
  const day = busiestDay(spent);
  const isNow = today.startsWith(month);
  return {
    period: isNow
      ? t.soFar(formatShortDate(`${month}-01`), formatShortDate(today))
      : monthLabel(month, true),
    items,
    total: amounts ? formatPeso(totals(spent).expenses) : "100%",
    facts: [t.count(spent.length), ...(day === null ? [] : [t.busiest(day)])],
    thanks: jokes ? t.thanks : t.plainThanks,
  };
}
