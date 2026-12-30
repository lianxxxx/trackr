import { describe, expect, it } from "vitest";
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
