import { describe, expect, it } from "vitest";
import { parseQuickAdd } from "@/lib/quickAdd";

const accounts = [
  { id: "g", name: "GCash" },
  { id: "b", name: "BPI Savings" },
  { id: "bb", name: "BPI Payroll" },
  { id: "c", name: "Cash" },
  { id: "m", name: "Maya" },
];
const base = {
  accounts,
  history: [] as { title: string; category: string; type: "income" | "expense" }[],
  lastAccountId: "c",
  today: "2027-01-01",
};
const parse = (text: string, over: Partial<typeof base> = {}) =>
  parseQuickAdd(text, { ...base, ...over });

describe("parseQuickAdd", () => {
  it("reads amount, title and account", () => {
    expect(parse("140 milktea gcash")).toEqual({
      amount: 140,
      title: "Milktea",
      type: "expense",
      category: "Food",
      date: "2027-01-01",
      accountId: "g",
      accountTyped: true,
      unsureAmount: false,
    });
  });

  it.each([
    ["1.5k shoes", 1500],
    ["1.25K shoes", 1250],
    ["₱1,234.50 shoes", 1234.5],
    ["₱ 80 kape", 80],
    ["80php kape", 80],
    ["80 pesos kape", 80],
    ["P80 kape", 80],
    ["kape 80", 80],
    ["99.75 kape", 99.75],
  ])("understands %s", (text, amount) => {
    const r = parse(text);
    expect(r.amount).toBe(amount);
    expect(["Shoes", "Kape"]).toContain(r.title);
  });

  it.each(["", "milktea", "0 kape", "-50 kape", "1.234 kape", "09171234567 load", "9999999999 kape", "1,50 kape"])(
    "finds no amount in %j",
    (text) => expect(parse(text).amount).toBeNull(),
  );

  it("does not take a number that is part of a name", () => {
    expect(parse("7-eleven 55")).toMatchObject({
      amount: 55,
      title: "7-eleven",
      unsureAmount: false,
    });
  });

  it("picks the likely price and says it is unsure", () => {
    expect(parse("2 milktea 280")).toMatchObject({
      amount: 280,
      title: "2 milktea",
      unsureAmount: true,
    });
    expect(parse("₱50 bus 155")).toMatchObject({
      amount: 50,
      title: "Bus 155",
      unsureAmount: false,
    });
  });

  it("understands days, across the new year", () => {
    expect(parse("50 jeep kahapon")).toMatchObject({
      date: "2026-12-31",
      title: "Jeep",
      category: "Transport",
    });
    expect(parse("50 jeep yesterday").date).toBe("2026-12-31");
    expect(parse("300 inom kagabi").date).toBe("2026-12-31");
    expect(parse("50 jeep kamakalawa").date).toBe("2026-12-30");
    expect(parse("50 jeep ngayon")).toMatchObject({
      date: "2027-01-01",
      title: "Jeep",
    });
  });

  it("knows sahod is income", () => {
    expect(parse("sahod 18000")).toMatchObject({
      amount: 18000,
      title: "Sahod",
      type: "income",
      category: "Salary",
    });
    expect(parse("raket 5k maya")).toMatchObject({
      type: "income",
      category: "Freelance",
      accountId: "m",
    });
  });

  it("finds accounts by full name or a first word only one has", () => {
    expect(parse("50 load sa GCASH")).toMatchObject({
      accountId: "g",
      title: "Load",
    });
    expect(parse("50 load bpi savings")).toMatchObject({
      accountId: "b",
      title: "Load",
    });
    // Two BPI accounts: do not guess.
    expect(parse("50 load bpi")).toMatchObject({
      accountId: "c",
      accountTyped: false,
      title: "Load bpi",
    });
    expect(parse("50 load g-cash").accountId).toBe("g");
  });

  it("uses the last account when none is typed, if it still exists", () => {
    expect(parse("50 kape")).toMatchObject({
      accountId: "c",
      accountTyped: false,
    });
    expect(parse("50 kape", { lastAccountId: "deleted" }).accountId).toBeNull();
  });

  it("learns the category from what was picked before, newest first", () => {
    const history = [
      { title: "Milktea", category: "Gala", type: "expense" as const },
      { title: "milktea", category: "Food", type: "expense" as const },
      { title: "Grab to work", category: "Work", type: "expense" as const },
      { title: "Lunch", category: "Salary", type: "income" as const },
    ];
    expect(parse("140 MILKTEA", { history }).category).toBe("Gala");
    expect(parse("200 grab pauwi", { history }).category).toBe("Work");
    expect(parse("200 lunch", { history }).category).toBe("Food");
    expect(parse("200 qwerty", { history }).category).toBe("Other");
  });

  it("leaves the title empty when only a price was typed", () => {
    expect(parse("120 gcash")).toMatchObject({ title: "", accountId: "g" });
  });

  it("survives odd input", () => {
    expect(parse("  140   MILKTEA   ").title).toBe("MILKTEA");
    expect(parse("140 " + "a".repeat(200)).title).toHaveLength(80);
    expect(parse("140 <b>x</b> (.*) 🧋").title).toBe("<b>x</b> (.*) 🧋");
    expect(parse("140 constructor").category).toBe("Other");
  });
});
