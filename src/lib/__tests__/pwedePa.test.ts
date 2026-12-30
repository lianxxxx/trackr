import { describe, expect, it } from "vitest";
import { pwedePa, type PwedePaInput } from "@/lib/pwedePa";
import type { Bill } from "@/lib/schedule";
import type { Account } from "@/lib/types";

const account = (id: string, balance: number, type: Account["type"] = "ewallet") => ({
  id,
  name: id,
  type,
  balance,
});
const rent: Bill = {
  id: "rent",
  title: "Rent",
  amount: 1000,
  repeat: "monthly",
  dueDate: "2027-01-10",
  dueDay: 10,
};
const spent = (amount: number, over = {}) => ({
  amount,
  type: "expense" as const,
  date: "2027-01-05",
  accountId: "gcash",
  ...over,
});

// Jan 5 to Jan 14 is 10 days, with payday on the 15th.
const base: PwedePaInput = {
  accounts: [account("gcash", 3000)],
  spendingIds: ["gcash"],
  bills: [],
  setAside: 0,
  transactions: [],
  schedule: { kind: "twice-monthly", days: [15, 30] },
  today: "2027-01-05",
};
const run = (over: Partial<PwedePaInput> = {}) => {
  const result = pwedePa({ ...base, ...over });
  if (result.status === "needs-setup") throw new Error("unexpected setup");
  return result;
};

describe("pwedePa", () => {
  it("divides the money by the days left, today included", () => {
    expect(run()).toMatchObject({
      status: "ok",
      today: 300,
      perDay: 300,
      daysLeft: 10,
      end: "2027-01-15",
    });
  });

  it("takes out bills due before payday and savings", () => {
    expect(run({ bills: [rent], setAside: 500 })).toMatchObject({
      money: 3000,
      billsTotal: 1000,
      setAside: 500,
      free: 1500,
      today: 150,
    });
  });

  it("lowers today's number by exactly what was spent today", () => {
    const after = run({
      accounts: [account("gcash", 2900)],
      transactions: [spent(100)],
    });
    expect(after).toMatchObject({ status: "ok", perDay: 300, today: 200 });
  });

  it("shows 0 and a new daily number after going over today", () => {
    const after = run({
      accounts: [account("gcash", 2100)],
      transactions: [spent(900)],
    });
    expect(after).toMatchObject({
      status: "done-today",
      today: 0,
      overBy: 600,
      tomorrow: 233.33,
    });
  });

  it("does not change when a reserved bill gets paid", () => {
    const before = run({ bills: [rent] });
    const after = run({
      accounts: [account("gcash", 2000)],
      bills: [{ ...rent, dueDate: "2027-02-10" }],
      transactions: [spent(1000, { billId: "rent" })],
    });
    expect(after.today).toBe(before.today);
  });

  it("never counts credit cards, even when picked for spending", () => {
    const accounts = [account("gcash", 3000), account("card", 50000, "credit")];
    expect(run({ accounts, spendingIds: ["gcash", "card"] }).today).toBe(300);
    expect(
      pwedePa({ ...base, accounts, spendingIds: ["card"] }).status,
    ).toBe("needs-setup");
  });

  it("ignores spending that did not touch the spending accounts", () => {
    const transactions = [
      spent(100, { accountId: "card" }),
      spent(100, { accountId: null }),
      spent(100, { date: "2027-01-04" }),
      spent(100, { type: "income" }),
    ];
    expect(run({ transactions }).today).toBe(300);
  });

  it("shows 0 and how much is missing when money is short", () => {
    expect(
      run({ accounts: [account("gcash", 400)], bills: [rent] }),
    ).toMatchObject({ status: "short", today: 0, shortBy: 600, tomorrow: 0 });
    expect(run({ accounts: [account("gcash", -50)] })).toMatchObject({
      status: "short",
      shortBy: 50,
    });
  });

  it("shows 0 with no money and nothing owed", () => {
    expect(run({ accounts: [account("gcash", 0)] })).toMatchObject({
      status: "empty",
      today: 0,
      shortBy: 0,
    });
  });

  it("uses all that is left on the last day before payday", () => {
    expect(run({ today: "2027-01-14" })).toMatchObject({
      daysLeft: 1,
      today: 3000,
      tomorrow: null,
    });
  });

  it("starts a new stretch on payday", () => {
    expect(run({ today: "2027-01-15" })).toMatchObject({
      paydayToday: true,
      daysLeft: 15,
      today: 200,
    });
    expect(run().paydayToday).toBe(false);
  });

  it("asks for setup with no accounts or a date that has passed", () => {
    expect(pwedePa({ ...base, spendingIds: [] })).toEqual({
      status: "needs-setup",
      reason: "accounts",
    });
    expect(
      pwedePa({ ...base, schedule: { kind: "until", date: "2027-01-04" } }),
    ).toEqual({ status: "needs-setup", reason: "date" });
  });

  it("adds centavos without leftovers and rounds down", () => {
    const accounts = [account("gcash", 0.1), account("cash", 0.2, "cash")];
    const all = { accounts, spendingIds: ["gcash", "cash"] };
    expect(run(all).money).toBe(0.3);
    expect(run(all).today).toBe(0.03);
    expect(run({ accounts: [account("gcash", 100)], today: "2027-01-08" }).today).toBe(14.28);
  });

  it("never promises more than there is", () => {
    for (let i = 0; i < 2000; i++) {
      const balance = ((i * 7919) % 1_000_003) / 100;
      const used = ((i * 104729) % 50_021) / 100;
      const day = String((i % 28) + 1).padStart(2, "0");
      const today = `2027-01-${day}`;
      const r = run({
        accounts: [account("gcash", balance)],
        transactions: [spent(used, { date: today })],
        setAside: i % 300,
        today,
      });
      expect(r.today).toBeGreaterThanOrEqual(0);
      const cents = (n: number) => Math.round(n * 100);
      expect(
        cents(r.today) + cents(r.tomorrow ?? 0) * (r.daysLeft - 1),
      ).toBeLessThanOrEqual(Math.max(0, cents(r.free)));
    }
  });
});
