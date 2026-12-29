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

  it.each([
    ["BPI Salary", "140 kape sa bpi salary"],
    ["Salary Account", "140 kape salary account"],
    ["Salary Account", "140 kape salary"],
    ["Salary", "140 kape sa salary"],
    ["Freelance Funds", "140 kape sa freelance funds"],
  ])("spending from an account named %j is still spending", (name, text) => {
    const own = [{ id: "g", name: "GCash" }, { id: "x", name }];
    expect(parse(text, { accounts: own, lastAccountId: "g" })).toMatchObject({
      type: "expense",
      category: "Food",
      title: "Kape",
      accountId: "x",
    });
  });

  it("does not let an account named after a loan block income", () => {
    const own = [{ id: "x", name: "BPI Loan" }];
    expect(parse("sahod 18000 bpi loan", { accounts: own }).type).toBe("income");
  });

  it.each([
    ["dinner jan 13th 500", "Food"],
    ["jan 13th kuryente 1800", "Bills"],
    ["13th floor canteen 90", "Other"],
  ])("only 13th month is income, not %j", (text, category) =>
    expect(parse(text)).toMatchObject({ type: "expense", category }),
  );

  it("does not turn an item into income after one refund", () => {
    const item = (type: "income" | "expense") => ({
      title: "Shopee",
      category: type === "income" ? "Other" : "Shopping",
      type,
    });
    const history = [item("income"), item("expense"), item("expense")];
    expect(parse("500 shopee", { history })).toMatchObject({
      type: "expense",
      category: "Shopping",
    });
  });

  it.each([
    "bayad sa raket 5000",
    "bayad freelance client 8000",
    "raket bayad ni client 5000",
    "sahod 18000 bawas tax",
  ])("knows %j is income", (text) =>
    expect(parse(text).type).toBe("income"),
  );

  it("is unsure about a k typed apart from its number", () => {
    expect(parse("shoes 1.5 k.")).toMatchObject({
      amount: 1500,
      title: "Shoes",
      unsureAmount: true,
    });
    expect(parse("500 k mama").unsureAmount).toBe(true);
    expect(parse("1.5k shoes").unsureAmount).toBe(false);
  });

  it("sees a transfer by first names, but not in normal lines", () => {
    const own = [{ id: "g", name: "GCash" }, { id: "b", name: "BPI Savings" }, { id: "m", name: "Maya" }, { id: "c", name: "Cash" }];
    const flag = (text: string) => parse(text, { accounts: own }).maybeTransfer;
    expect(flag("500 gcash to bpi")).toBe(true);
    expect(flag("1000 bpi to gcash")).toBe(true);
    expect(flag("cash gift 1000 gcash")).toBe(false);
    expect(flag("lunch with maya 250 gcash")).toBe(false);
    expect(flag("paid cash in jollibee 200")).toBe(false);
  });

  it("goes by the first word when two past entries are equally close", () => {
    const history = [
      { title: "Regalo officemates", category: "Shopping", type: "expense" as const },
      { title: "Dinner", category: "Date", type: "expense" as const },
    ];
    expect(parse("dinner officemates 300", { history }).category).toBe("Date");
  });

  it.each([
    "13th month ni yaya 5000",
    "bayad 13th month ni yaya 5000",
    "milktea after sahod 140",
  ])("knows %j is spending", (text) =>
    expect(parse(text).type).toBe("expense"),
  );

  it("reads 13th-month with a dash", () => {
    expect(parse("13th-month 18000")).toMatchObject({
      type: "income",
      category: "Salary",
    });
  });

  it("keeps the category when the item is also the account", () => {
    const own = [{ id: "x", name: "Grab" }];
    expect(parse("grab 200 pauwi", { accounts: own }).category).toBe("Transport");
  });

  it("flags cash in anywhere, but not cash in a place", () => {
    expect(parse("gcash cash in 500").maybeTransfer).toBe(true);
    expect(parse("nag cash in 500 gcash").maybeTransfer).toBe(true);
    expect(parse("paid cash in jollibee 200").maybeTransfer).toBe(false);
  });
});
