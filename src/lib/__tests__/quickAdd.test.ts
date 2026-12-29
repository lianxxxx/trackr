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
      maybeTransfer: false,
    });
  });

  it.each([
    ["1.5 k shoes", 1500],
    ["P 80 kape", 80],
    ["140, kape", 140],
    ["kape 140.", 140],
    ["(140) kape", 140],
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
      { title: "Lunch refund", category: "Salary", type: "income" as const },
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

  it("remembers the type that was picked for the same title", () => {
    const history = [
      { title: "Allowance", category: "Investment", type: "income" as const },
      {
        title: "Sahod helper",
        category: "Other",
        type: "expense" as const,
      },
    ];
    expect(parse("5000 allowance", { history })).toMatchObject({
      type: "income",
      category: "Investment",
    });
    expect(parse("sahod helper 5000", { history })).toMatchObject({
      type: "expense",
      category: "Other",
    });
  });

  it.each([
    "bayad sweldo ni yaya 5000",
    "5000 sahod ni ate kasambahay",
    "bayad salary loan 2000",
    "sss salary loan 1500",
    "load bonus 50",
    "bawas sahod 500",
  ])("knows %j is not income", (text) =>
    expect(parse(text).type).toBe("expense"),
  );

  it.each(["13th month 18000", "13th month pay 18k", "sahod ko 18000"])(
    "knows %j is income",
    (text) =>
      expect(parse(text)).toMatchObject({ type: "income", category: "Salary" }),
  );

  it("does not let an account name swallow the item", () => {
    const own = (name: string) => ({ accounts: [...accounts, { id: "x", name }] });
    expect(parse("salary 18000", own("Salary Account"))).toMatchObject({
      type: "income",
      title: "Salary",
      category: "Salary",
      accountId: "c",
    });
    expect(parse("salary 18000", own("Salary"))).toMatchObject({
      type: "income",
      title: "Salary",
      accountId: "x",
    });
    expect(parse("200 grab", own("Grab Pay"))).toMatchObject({
      title: "Grab",
      category: "Transport",
      accountId: "c",
    });
    expect(parse("200 kape grab pay", own("Grab Pay"))).toMatchObject({
      title: "Kape",
      accountId: "x",
    });
    expect(parse("50 my lunch", own("My Wallet")).accountId).toBe("c");
  });

  it("ignores filler words and prefers the closest past entry", () => {
    const past = (title: string, category: string) => ({
      title,
      category,
      type: "expense" as const,
    });
    const history = [
      past("Sapatos kay Ana", "Shopping"),
      past("Bayad kuryente", "Bills"),
      past("Jollibee", "Treats"),
    ];
    expect(parse("bayad jeep 13", { history }).category).toBe("Transport");
    expect(parse("jollibee kay ana 200", { history }).category).toBe("Treats");
    expect(parse("gift kay mark 500", { history }).category).toBe("Other");
  });

  it("understands days in more than one word", () => {
    expect(parse("last night 300 inom")).toMatchObject({
      date: "2026-12-31",
      title: "Inom",
    });
    expect(parse("grab 180 kahapong gabi")).toMatchObject({
      date: "2026-12-31",
      title: "Grab",
    });
    expect(parse("day before yesterday 50 jeep")).toMatchObject({
      date: "2026-12-30",
      title: "Jeep",
    });
    expect(parse("3 days ago jeep 50")).toMatchObject({
      date: "2026-12-29",
      amount: 50,
      title: "Jeep",
      unsureAmount: false,
    });
  });

  it("flags lines that look like moving money, not spending it", () => {
    for (const text of [
      "500 gcash to maya",
      "transfer 500 gcash",
      "lipat 500 sa maya",
      "withdraw 1000",
      "cash in 500 gcash",
    ]) {
      expect(parse(text).maybeTransfer, text).toBe(true);
    }
    expect(parse("transfer fee 15 gcash").maybeTransfer).toBe(false);
    expect(parse("140 milktea gcash").maybeTransfer).toBe(false);
  });

  it("stays quick with a long paste", () => {
    const start = performance.now();
    parse("word ".repeat(5000) + "140");
    expect(performance.now() - start).toBeLessThan(200);
  });
});
