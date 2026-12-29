import { describe, expect, it } from "vitest";
import { addDays } from "@/lib/dates";
import { peligro, type PeligroInput } from "@/lib/peligro";
import { isPayday, periodEnd } from "@/lib/schedule";

const today = "2027-01-08";
/** The same spending every day for the last `days` days, ending yesterday. */
const daily = (amount: number, days: number) =>
  Array.from({ length: days }, (_, i) => ({
    date: addDays(today, -1 - i),
    amount,
    title: "Food", category: "Food",
  }));
const base: PeligroInput = {
  money: 1000,
  setAside: 0,
  bills: [],
  expenses: daily(250, 14),
  today,
  end: "2027-01-15",
};

describe("peligro", () => {
  it("names the day the money runs out", () => {
    // 250 on the 8th, 9th, 10th and 11th.
    expect(peligro(base)).toMatchObject({
      status: "watch",
      pace: 250,
      runsOut: "2027-01-11",
      daysShort: 3,
    });
  });

  it("is danger when that is 2 days away or less", () => {
    expect(peligro({ ...base, money: 700 })).toMatchObject({
      status: "danger",
      runsOut: "2027-01-10",
    });
  });

  it("is safe when it lasts to the day before payday", () => {
    expect(peligro({ ...base, money: 1750 })).toMatchObject({
      status: "safe",
      runsOut: null,
      left: 0,
    });
    expect(peligro({ ...base, money: 1749.99 })).toMatchObject({
      runsOut: "2027-01-14",
    });
  });

  it("counts bills on the day they are due", () => {
    const rent = {
      id: "r",
      title: "Rent",
      amount: 500,
      repeat: "monthly" as const,
      dueDate: "2027-01-09",
      dueDay: 9,
    };
    expect(peligro({ ...base, bills: [rent] })).toMatchObject({
      runsOut: "2027-01-09",
    });
  });

  it("does not charge today twice", () => {
    // 250 already spent today, so today is done and 1000 covers 9 to 12.
    const expenses = [
      ...base.expenses,
      { date: today, amount: 250, title: "Food", category: "Food" },
    ];
    expect(peligro({ ...base, expenses })).toMatchObject({
      pace: 250,
      runsOut: "2027-01-12",
    });
  });

  it("leaves bills and one big item out of the pace", () => {
    const expenses = [
      ...base.expenses,
      { date: "2027-01-02", amount: 8000, title: "Bills", category: "Bills" },
      { date: "2027-01-02", amount: 900, title: "Food", category: "Food", billId: "net" },
      { date: "2027-01-03", amount: 25000, title: "Shopping", category: "Shopping" },
    ];
    const result = peligro({ ...base, expenses });
    expect(result).toMatchObject({ pace: 250, leftOut: 25000 });
  });

  it("keeps big items that come back, like weekly groceries", () => {
    const groceries = [1, 8, 15, 22].map((ago) => ({
      date: addDays(today, -ago),
      amount: 2800,
      title: "Food", category: "Food",
    }));
    const expenses = [...daily(100, 28), ...groceries];
    expect(peligro({ ...base, expenses })).toMatchObject({
      pace: 500,
      leftOut: 0,
    });
  });

  it("counts quiet days in the pace", () => {
    const expenses = [14, 12, 10, 8, 6].map((ago) => ({
      date: addDays(today, -ago),
      amount: 280,
      title: "Food", category: "Food",
    }));
    expect(peligro({ ...base, expenses })).toMatchObject({ pace: 100 });
  });

  it("says so when there is too little to go on", () => {
    const none = { status: "not-enough-data" };
    expect(peligro({ ...base, expenses: [] })).toMatchObject(none);
    expect(peligro({ ...base, expenses: daily(250, 6) })).toMatchObject(none);
    expect(peligro({ ...base, expenses: daily(250, 7) }).status).not.toBe(
      "not-enough-data",
    );
    // Only old entries say nothing about now.
    const old = daily(250, 10).map((e) => ({ ...e, date: "2026-10-01" }));
    expect(peligro({ ...base, expenses: old })).toMatchObject(none);
  });

  it("says the money is out, even with little data", () => {
    expect(peligro({ ...base, money: 0 })).toMatchObject({ status: "out" });
    expect(peligro({ ...base, money: 300, setAside: 300 })).toMatchObject({
      status: "out",
    });
    expect(peligro({ ...base, money: 0, expenses: [] })).toMatchObject({
      status: "out",
    });
  });

  it("does not spread a payday grocery run over the days after it", () => {
    const groceries = [1, 16].map((ago) => ({
      date: addDays("2027-01-16", -ago),
      amount: 4000,
      title: "Food", category: "Food",
    }));
    const everyday = Array.from({ length: 28 }, (_, i) => ({
      date: addDays("2027-01-16", -1 - i),
      amount: 200,
      title: "Food", category: "Food",
    }));
    expect(
      peligro({
        ...base,
        money: 5000,
        today: "2027-01-16",
        end: "2027-01-30",
        expenses: [...everyday, ...groceries],
      }),
    ).toMatchObject({ status: "safe", pace: 200, leftOut: 8000 });
  });

  it("does not trust old or broken up data", () => {
    const none = { status: "not-enough-data" };
    const on = (ago: number, amount: number) => ({
      date: addDays(today, -ago),
      amount,
      title: "Food", category: "Food",
    });
    const stale = Array.from({ length: 5 }, () => on(27, 100));
    expect(peligro({ ...base, expenses: stale })).toMatchObject(none);
    const returning = [on(28, 50), ...daily(300, 5)];
    expect(peligro({ ...base, expenses: returning })).toMatchObject(none);
    const oneDay = Array.from({ length: 5 }, () => on(7, 100));
    expect(peligro({ ...base, expenses: oneDay })).toMatchObject(none);
  });

  it("does not count a bill typed by hand as today's usual spending", () => {
    const expenses = [
      ...base.expenses,
      { date: today, amount: 2000, title: "Bills", category: "Bills" },
    ];
    expect(peligro({ ...base, expenses })).toMatchObject({
      runsOut: "2027-01-11",
    });
  });

  it("charges an overdue bill today", () => {
    const rent = {
      id: "r",
      title: "Rent",
      amount: 500,
      repeat: "monthly" as const,
      dueDate: "2027-01-05",
      dueDay: 5,
    };
    expect(peligro({ ...base, bills: [rent] })).toMatchObject({
      runsOut: "2027-01-09",
    });
  });

  it("is sure without a pace when the bills alone are too much", () => {
    const rent = {
      id: "r",
      title: "Rent",
      amount: 5000,
      repeat: "monthly" as const,
      dueDate: "2027-01-12",
      dueDay: 12,
    };
    expect(
      peligro({ ...base, money: 3000, bills: [rent], expenses: [] }),
    ).toMatchObject({ status: "watch", runsOut: "2027-01-12", pace: null });
  });

  it.each([
    [8000, 5000],
    [20000, 8000],
    [9000, 9000],
  ])("does not call two separate big buys a habit: %d and %d", (a, b) => {
    const expenses = [
      ...daily(250, 28),
      { date: "2027-01-02", amount: a, title: "Phone", category: "Shopping" },
      { date: "2026-12-24", amount: b, title: "Shoes", category: "Shopping" },
    ];
    expect(peligro({ ...base, expenses })).toMatchObject({
      pace: 250,
      leftOut: a + b,
    });
  });

  it("knows a habit outside Food by its title, or by the third time", () => {
    const big = (ago: number, title: string) => ({
      date: addDays(today, -ago),
      amount: 2800,
      title,
      category: "Pets",
    });
    const run = (...items: ReturnType<typeof big>[]) =>
      peligro({ ...base, expenses: [...daily(100, 28), ...items] });
    expect(run(big(3, "Dog food"), big(10, "dog food "))).toMatchObject({
      pace: 300,
    });
    expect(run(big(3, "Dog food"), big(17, "Dog food"))).toMatchObject({
      pace: 100,
    });
    expect(run(big(3, "Vet"), big(17, "Cage"))).toMatchObject({ pace: 100 });
    expect(run(big(3, "A"), big(12, "B"), big(21, "C"))).toMatchObject({
      pace: 400,
    });
  });

  it("answers the same when 4 weeks hold only one payday trip", () => {
    const payday = "2027-01-30";
    const expenses = [
      ...Array.from({ length: 40 }, (_, i) => ({
        date: addDays(payday, -1 - i),
        amount: 200,
        title: "Ulam",
        category: "Food",
      })),
      ...["2026-12-30", "2027-01-15"].map((date) => ({
        date,
        amount: 4000,
        title: "Grocery",
        category: "Food",
      })),
    ];
    expect(
      peligro({ ...base, expenses, today: payday, end: "2027-02-15" }),
    ).toMatchObject({ leftOut: 4000, pace: 200 });
  });

  it("does not inflate the pace of someone who logs every few days", () => {
    const expenses = Array.from({ length: 12 }, (_, i) => ({
      date: addDays(today, -5 - i * 5),
      amount: 500,
      title: "Palengke",
      category: "Food",
    }));
    // 5, 10, 15, 20 and 25 days ago: 2,500 over the full 28 days.
    expect(peligro({ ...base, expenses })).toMatchObject({ pace: 89.29 });
  });

  it("never cries wolf for someone whose money really lasts", () => {
    // Paid on the 15th and 30th. Groceries on payday, then 200 a day from 4,000.
    const schedule = { kind: "twice-monthly", days: [15, 30] } as const;
    const expenses: PeligroInput["expenses"] = [];
    const alarms: string[] = [];
    let money = 4000;
    for (let day = "2026-11-15"; day < "2027-06-01"; day = addDays(day, 1)) {
      if (isPayday(schedule, day)) {
        money = 4000;
        expenses.push({ date: day, amount: 4000, title: "Grocery", category: "Food" });
      }
      money -= 200;
      expenses.push({ date: day, amount: 200, title: "Ulam", category: "Food" });
      const end = periodEnd(schedule, day)!;
      const { status } = peligro({ ...base, money, expenses, today: day, end });
      if (day >= "2027-01-01" && status !== "safe") alarms.push(`${day} ${status}`);
    }
    expect(alarms).toEqual([]);
  });
});
