import { describe, expect, it } from "vitest";
import { copy } from "@/lib/copy";
import { addDays } from "@/lib/dates";
import { moveBalance } from "@/lib/balances";
import { demoData, MOODS, type Mood } from "@/lib/demo";
import { groupByDay, homeFrom, type Home } from "@/lib/home";

const EXPECTED: Record<Mood, string> = {
  ayos: "safe",
  ingat: "watch",
  peligro: "danger",
  kulang: "out",
};

const demoHome = (mood: Mood, today: string): Home => {
  const data = demoData(mood, today);
  const home = homeFrom({ ...data, settings: data, today });
  if (home.setup) throw new Error("The demo is set up.");
  return home;
};

describe("demo data", () => {
  it.each(MOODS)("shows the %s mood on every day of the year", (mood) => {
    for (let i = 0; i < 366; i++) {
      const today = addDays("2027-06-15", i);
      const home = demoHome(mood, today);
      expect(home.tone, today).toBe(EXPECTED[mood]);
      expect(home.pwede.daysLeft).toBe(11);
      if (mood !== "kulang") expect(home.pwede.today).toBeGreaterThan(0);
    }
  });

  it("explains a shortfall without dividing it", () => {
    const today = "2027-01-04";
    const { pwede } = demoHome("kulang", today);
    if (pwede.status !== "short") throw new Error("kulang should be short");
    expect(copy.math.lines(pwede).map((l) => l.label)).toEqual([
      "Pera mo ngayon",
      "Bills bago sahod",
      "Nakatabing ipon",
    ]);
    expect(pwede.shortBy).toBeCloseTo(pwede.billsTotal + pwede.setAside - pwede.money, 2);
    expect(copy.math.total(pwede).label).toBe("Kulang");
  });

  it("has unique ids and no entries from the future", () => {
    const { transactions } = demoData("ayos", "2027-01-04");
    expect(new Set(transactions.map((t) => t.id)).size).toBe(
      transactions.length,
    );
    expect(transactions.every((t) => t.date <= "2027-01-04")).toBe(true);
    expect(transactions.length).toBeGreaterThan(40);
  });

  it("finds entries by anything shown on the row", () => {
    const { transactions, accounts } = demoData("ayos", "2027-01-04");
    const find = (search: string) =>
      groupByDay(transactions, accounts, search).flatMap((g) => g.entries);
    const gcash = find("gcash");
    expect(gcash.length).toBeGreaterThan(0);
    expect(gcash.every((t) => t.accountId === "gcash")).toBe(true);
    for (const price of ["1,299", "₱1,299", "1299"]) {
      expect(find(price).map((t) => t.amount)).toContain(1299);
    }
    expect(find("zzz")).toEqual([]);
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
