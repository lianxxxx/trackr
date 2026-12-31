import { describe, expect, it } from "vitest";
import { usualAccount } from "@/lib/balances";
import { LANGUAGES } from "@/lib/copy";
import { kayaBa } from "@/lib/kayaBa";
import { homeFrom, type HomeData } from "@/lib/home";
import { moneySetupSchema, validate } from "@/lib/schemas";

const today = "2027-01-04";
const base: HomeData = {
  accounts: [
    { id: "g", name: "GCash", type: "ewallet", balance: 1100, forSpending: true },
    { id: "s", name: "Ipon", type: "bank", balance: 9000, forSpending: false },
    { id: "c", name: "Card", type: "credit", balance: 5000, forSpending: true },
  ],
  transactions: [],
  bills: [],
  settings: { schedule: { kind: "monthly", day: 15 }, setAside: 0 },
  today,
};

describe("homeFrom", () => {
  it("counts only the accounts picked for spending, never credit", () => {
    const home = homeFrom(base);
    if (home.setup) throw new Error("should be set up");
    expect(home.pwede.money).toBe(1100);
    expect(home.pwede.today).toBe(100);
  });

  it("says what is missing", () => {
    expect(homeFrom({ ...base, settings: null })).toEqual({ setup: "payday" });
    expect(homeFrom({ ...base, accounts: base.accounts.slice(1) })).toEqual({
      setup: "accounts",
    });
    const until = { schedule: { kind: "until", date: "2027-01-03" }, setAside: 0 } as const;
    expect(homeFrom({ ...base, settings: until })).toEqual({ setup: "date" });
  });
});

describe("bills on the home screen", () => {
  const bill = { id: "b", title: "Renta", amount: 500, repeat: "monthly" as const, dueDate: "2027-01-05", dueDay: 5 };

  it("shows one due on payday tomorrow, but leaves it out of the number", () => {
    const settings = { schedule: { kind: "monthly", day: 5 } as const, setAside: 0 };
    const home = homeFrom({ ...base, settings, bills: [bill, { ...bill, id: "far", dueDate: "2027-01-09" }] });
    if (home.setup) throw new Error("should be set up");
    expect(home.nextBills.map((b) => b.id)).toEqual(["b"]);
    expect(home.pwede.bills).toEqual([]);
    expect(home.pwede.today).toBe(1100);
  });

  it("a payment stays out of today's spending after its bill is deleted", () => {
    const paid = { id: "p", title: "Meralco", amount: 500, type: "expense", category: "Bills", date: today, note: "", accountId: "g", billDue: "2027-01-05" } as const;
    const home = homeFrom({ ...base, transactions: [{ ...paid, billId: null }] });
    if (home.setup) throw new Error("should be set up");
    expect(home.pwede.spentToday).toBe(0);
    expect(home.pwede.today).toBe(100);
  });
});

describe("someone without a fixed payday", () => {
  it.each(Object.entries(LANGUAGES))("never hears about a payday, only the date they picked (%s)", (_, copy) => {
    const until = "2027-01-08";
    for (const balance of [0, 1100, 40000]) {
      const home = homeFrom({
        ...base,
        accounts: [{ ...base.accounts[0], balance }],
        bills: [{ id: "b", title: "Load", amount: 200, repeat: "monthly", dueDate: "2027-01-06", dueDay: 6 }],
        settings: { schedule: { kind: "until", date: until }, setAside: 0 },
      });
      if (home.setup) throw new Error("should be set up");
      expect(home.until).toBe(until);
      expect(home.days.at(-1)?.date).toBe(until);
      const words = [
        ...copy.underNumber(home),
        ...copy.math.lines(home.pwede, until).map((l) => l.label),
        copy.kaya.answer(kayaBa(300, home.pwede)!, until),
      ].join(" ");
      expect(words).not.toMatch(/payday|sahod|Jan 9/i);
      expect(words).toContain("Jan 8");
    }
  });
});

describe("the account picked for an entry", () => {
  const used = (...ids: string[]) => ids.map((accountId) => ({ accountId }));
  it("is the last one used that the number counts, never savings or credit", () => {
    const cash = { ...base.accounts[0], id: "k", name: "Cash" };
    const accounts = [...base.accounts, cash];
    expect(usualAccount(accounts, used("c", "s", "k", "g"))).toBe("k");
    expect(usualAccount(accounts, used("c"))).toBe("g");
    expect(usualAccount(base.accounts.slice(1), used("c", "s"))).toBeNull();
  });
});

describe("first time setup", () => {
  const form = {
    schedule: { kind: "twice-monthly", day1: "15", day2: "30", weekday: "5", until: "" },
    setAside: "",
    balances: { Cash: "500", GCash: "", Bank: "" },
    picked: [],
  };
  const check = (changes: object) => validate(moneySetupSchema, { ...form, ...changes });

  it("reads each kind of payday and ignores the other fields", () => {
    const read = (s: object) => check({ schedule: { ...form.schedule, ...s } }).data?.schedule;
    expect(read({})).toEqual({ kind: "twice-monthly", days: [15, 30] });
    expect(read({ kind: "monthly" })).toEqual({ kind: "monthly", day: 15 });
    expect(read({ kind: "weekly" })).toEqual({ kind: "weekly", weekday: 5 });
    expect(read({ kind: "until", until: "2099-01-31" })).toEqual({ kind: "until", date: "2099-01-31" });
  });

  it("names the field that needs fixing", () => {
    const errors = (changes: object) => Object.keys(check(changes).errors ?? {});
    expect(errors({ schedule: { ...form.schedule, day2: "15" } })).toEqual(["day2"]);
    expect(errors({ schedule: { ...form.schedule, day1: "32" } })).toEqual(["day1"]);
    expect(errors({ schedule: { ...form.schedule, kind: "until" } })).toEqual(["until"]);
    expect(errors({ schedule: { ...form.schedule, kind: "until", until: "2020-01-01" } })).toEqual(["until"]);
    expect(errors({ setAside: "-5" })).toEqual(["setAside"]);
    expect(errors({ balances: { Cash: "" } })).toEqual(["accounts"]);
    expect(errors({ balances: { Cash: "." } })).toEqual(["Cash"]);
  });

  it("takes 0 as a real balance and blank as no account", () => {
    expect(check({ balances: { Cash: "0", GCash: "" } }).data?.balances).toEqual({ Cash: 0, GCash: null });
  });
});
