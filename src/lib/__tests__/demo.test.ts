import { describe, expect, it } from "vitest";
import { addDays } from "@/lib/dates";
import { demoData, MOODS, moveBalance, type Mood } from "@/lib/demo";
import { homeFrom } from "@/lib/home";

const EXPECTED: Record<Mood, string> = {
  ayos: "safe",
  ingat: "watch",
  peligro: "danger",
  kulang: "out",
};

describe("demo data", () => {
  it.each(MOODS)("shows the %s mood on every day of the year", (mood) => {
    for (let i = 0; i < 366; i++) {
      const today = addDays("2027-06-15", i);
      const home = homeFrom({ ...demoData(mood, today), today });
      expect(home.tone, today).toBe(EXPECTED[mood]);
      expect(home.pwede.daysLeft).toBe(11);
      if (mood !== "kulang") expect(home.pwede.today).toBeGreaterThan(0);
    }
  });

  it("has unique ids and no entries from the future", () => {
    const { transactions } = demoData("ayos", "2027-01-04");
    expect(new Set(transactions.map((t) => t.id)).size).toBe(
      transactions.length,
    );
    expect(transactions.every((t) => t.date <= "2027-01-04")).toBe(true);
    expect(transactions.length).toBeGreaterThan(40);
  });

  it("moves a balance and puts it back on undo", () => {
    const accounts = [
      { id: "g", name: "GCash", type: "ewallet" as const, balance: 100.1 },
      { id: "c", name: "Cash", type: "cash" as const, balance: 50 },
    ];
    const kape = { type: "expense" as const, amount: 100.05, accountId: "g" };
    const after = moveBalance(accounts, kape, 1);
    expect(after.map((a) => a.balance)).toEqual([0.05, 50]);
    expect(moveBalance(after, kape, -1)).toEqual(accounts);
    const sahod = { type: "income" as const, amount: 10, accountId: "c" };
    expect(moveBalance(accounts, sahod, 1)[1].balance).toBe(60);
    expect(moveBalance(accounts, { ...kape, accountId: null }, 1)).toEqual(
      accounts,
    );
  });
});
