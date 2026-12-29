import { describe, expect, it } from "vitest";
import { addDays } from "@/lib/dates";
import { peligro, type PeligroInput } from "@/lib/peligro";

const today = "2027-01-08";
/** The same spending every day for the last `days` days, ending yesterday. */
const daily = (amount: number, days: number) =>
  Array.from({ length: days }, (_, i) => ({
    date: addDays(today, -1 - i),
    amount,
    category: "Food",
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
      { date: today, amount: 250, category: "Food" },
    ];
    expect(peligro({ ...base, expenses })).toMatchObject({
      pace: 250,
      runsOut: "2027-01-12",
    });
  });

  it("leaves bills and one big item out of the pace", () => {
    const expenses = [
      ...base.expenses,
      { date: "2027-01-02", amount: 8000, category: "Bills" },
      { date: "2027-01-02", amount: 900, category: "Food", billId: "net" },
      { date: "2027-01-03", amount: 25000, category: "Shopping" },
    ];
    const result = peligro({ ...base, expenses });
    expect(result).toMatchObject({ pace: 250, leftOut: 25000 });
  });

  it("keeps big items that come back, like weekly groceries", () => {
    const groceries = [1, 8, 15, 22].map((ago) => ({
      date: addDays(today, -ago),
      amount: 2800,
      category: "Food",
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
      category: "Food",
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
});
