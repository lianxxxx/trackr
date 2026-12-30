import { describe, expect, it } from "vitest";
import { percents, resibo } from "@/lib/resibo";
import type { Transaction } from "@/lib/types";

const today = "2027-01-20";
let n = 0;
const entry = (more: Partial<Transaction>): Transaction => ({
  id: String((n += 1)), title: "Kape kasama si Bea", amount: 100, type: "expense",
  category: "Food", date: "2027-01-04", note: "sikreto", accountId: null, ...more,
});
const quiet = { amounts: false, jokes: true };

describe("percents", () => {
  it("always add up to 100", () => {
    expect(percents([1, 1, 1])).toEqual([34, 33, 33]);
    expect(percents([])).toEqual([]);
    expect(percents([0, 0])).toEqual([0, 0]);
    for (const list of [[0.05, 0.05, 999999999.99], [1, 2, 3, 4, 5, 6, 7], [33.33, 66.67]]) {
      expect(percents(list).reduce((a, b) => a + b, 0)).toBe(100);
    }
  });
});

describe("the receipt", () => {
  it("shows no amount, title, note or typed category unless asked", () => {
    const list = [
      entry({ amount: 1234.56 }),
      entry({ amount: 765.44, category: "Utang ni Kuya Jun" }),
      entry({ amount: 0.01, category: "Health" }),
    ];
    const text = JSON.stringify(resibo(list, "2027-01", today, quiet));
    for (const secret of ["₱", "1,234", "765", "2,000", "Bea", "sikreto", "Jun"]) {
      expect(text).not.toContain(secret);
    }
    expect(text).toContain("62%");
    expect(text).toContain("<1%");
    const open = resibo(list, "2027-01", today, { ...quiet, amounts: true })!;
    expect(open.items.map((i) => i.amount)).toEqual(["₱1,234.56", "₱765.44", "₱0.01"]);
    expect(open.total).toBe("₱2,000.01");
  });

  it("counts only spending that already happened in that month", () => {
    const list = [
      entry({}),
      entry({ type: "income", category: "Salary", amount: 9000 }),
      entry({ date: "2027-01-25" }),
      entry({ date: "2026-12-31" }),
    ];
    const now = resibo(list, "2027-01", today, { ...quiet, amounts: true })!;
    expect(now.total).toBe("₱100");
    expect(now.period).toBe("Jan 1 hanggang Jan 20");
    expect(resibo(list, "2026-12", today, quiet)!.period).toBe("Dec 2026");
    expect(resibo(list, "2026-11", today, quiet)).toBeNull();
  });

  it("makes no jokes when the money is out", () => {
    const plain = resibo([entry({})], "2027-01", today, { amounts: false, jokes: false })!;
    expect(plain.items[0].name).toBe("Food");
    expect(plain.thanks).toEqual(["Salamat."]);
  });
});
