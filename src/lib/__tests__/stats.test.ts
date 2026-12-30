import { describe, expect, it } from "vitest";
import {
  inMonth,
  monthlySeries,
  monthSpending,
  percentChange,
  spendingByCategory,
  totals,
} from "@/lib/stats";
import type { TransactionType } from "@/lib/types";

const tx = (
  date: string,
  type: TransactionType,
  amount: number,
  category = "Food",
) => ({ date, type, amount, category });

describe("stats", () => {
  it("adds up every transaction, not only the first 10", () => {
    const many = Array.from({ length: 25 }, () => tx("2026-12-01", "expense", 100));
    expect(totals([...many, tx("2026-12-01", "income", 5000)])).toEqual({
      income: 5000,
      expenses: 2500,
      net: 2500,
    });
  });

  it("keeps the same month of different years apart", () => {
    const data = [tx("2025-12-05", "expense", 1), tx("2026-12-05", "expense", 2)];
    expect(totals(inMonth(data, "2026-12")).expenses).toBe(2);
  });

  it("lists months oldest first and fills empty ones with 0", () => {
    const series = monthlySeries(
      [tx("2026-12-05", "expense", 2), tx("2026-10-05", "income", 9)],
      3,
      "2026-12-25",
    );
    expect(series.map((m) => m.key)).toEqual(["2026-10", "2026-11", "2026-12"]);
    expect(series.map((m) => m.income)).toEqual([9, 0, 0]);
    expect(series.map((m) => m.expenses)).toEqual([0, 0, 2]);
  });

  it("has no percent change when last month was empty", () => {
    expect(percentChange(500, 0)).toBeNull();
    expect(percentChange(150, 100)).toBe(50);
    expect(percentChange(50, 100)).toBe(-50);
  });

  it("compares an unfinished month with the same days of the month before", () => {
    const data = [
      tx("2027-03-02", "expense", 100.1),
      tx("2027-03-03", "expense", 0.2, "Load"),
      tx("2027-03-03", "income", 9000),
      tx("2027-02-02", "expense", 40),
      tx("2027-02-10", "expense", 500),
      tx("2027-02-01", "expense", 7, "Bills"),
    ];
    expect(monthSpending(data, "2027-03", "2027-03-05")).toEqual({
      total: 100.3,
      before: 47,
      categories: [
        { name: "Food", value: 100.1, before: 40 },
        { name: "Load", value: 0.2, before: 0 },
      ],
    });
    // A finished month is compared whole.
    expect(monthSpending(data, "2027-02", "2027-03-05")).toMatchObject({ total: 547, before: 0 });
    expect(monthSpending(data, "2027-03", "2027-04-01").before).toBe(547);
  });

  it("sorts categories and groups the small ones", () => {
    const data = [
      tx("2026-12-01", "expense", 5, "A"),
      tx("2026-12-01", "expense", 50, "B"),
      tx("2026-12-01", "expense", 3, "C"),
      tx("2026-12-01", "income", 999, "Salary"),
    ];
    expect(spendingByCategory(data, 2)).toEqual([
      { name: "B", value: 50 },
      { name: "Everything else", value: 8 },
    ]);
  });
});
