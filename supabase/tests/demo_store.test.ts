import { beforeAll, describe, expect, it } from "vitest";
import { createDemoStore } from "@/lib/demoStore";
import type { Row, Table } from "@/lib/rows";
import type { Store } from "@/lib/store";
import { ANA, as, newDb, type Db } from "./db";

// The demo copies what the database does. Every step here runs on both, and
// both must end up the same.

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

const sqlStore = (pg: Db): Omit<Store, "loadSettings" | "saveSettings"> => ({
  payBill: async (p) => {
    const [{ paid }] = await as<{ paid: boolean }>(
      pg, ANA, "select pay_bill($1, $2, $3, $4, $5, $6) as paid",
      [p.billId, p.due, p.accountId, p.amount, p.date, p.id],
    );
    return paid;
  },
  list: (table) => as(pg, ANA, `select * from ${table}`),
  insert: async (table, rows) => {
    for (const row of rows) {
      const keys = [...Object.keys(row), "user_id"];
      await as(pg, ANA, `insert into ${table} (${keys}) values (${keys.map((_, i) => `$${i + 1}`)})`, [...Object.values(row), ANA]);
    }
  },
  update: async (table, id, changes) => {
    const keys = Object.keys(changes);
    await as(pg, ANA, `update ${table} set ${keys.map((k, i) => `${k} = $${i + 2}`)} where id = $1`, [id, ...Object.values(changes)]);
  },
  remove: async (table, ids) => {
    await as(pg, ANA, `delete from ${table} where id = any($1)`, [ids]);
  },
});

const demo = createDemoStore({
  accounts: [], transactions: [], bills: [], goals: [], transfers: [], loans: [], loanPayments: [], setAside: 0,
  schedule: { kind: "monthly", day: 15 },
});
let real: ReturnType<typeof sqlStore>;
beforeAll(async () => {
  real = sqlStore(await newDb());
});

const PLAIN: Record<string, string[]> = {
  accounts: ["id", "name", "balance"],
  // The database makes the id of a fee, so ids are not compared here.
  transactions: ["title", "amount", "type", "category", "account_id", "bill_id", "transfer_id"],
  bills: ["id", "title", "due_date", "due_day"],
  transfers: ["id", "from_account", "to_account", "amount"],
  loans: ["id", "person", "amount", "account_id"],
  loan_payments: ["id", "loan_id", "amount", "account_id"],
};
const plain = (value: unknown) =>
  value instanceof Date ? value.toISOString().slice(0, 10) : (value ?? null);
async function compare() {
  for (const [table, columns] of Object.entries(PLAIN)) {
    const read = async (store: Pick<Store, "list">) =>
      (await store.list(table as Table))
        .map((row: Row) => Object.fromEntries(columns.map((c) => [c, c === "amount" || c === "balance" ? Number(row[c]) : plain(row[c])])))
        .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
    expect(await read(demo), table).toEqual(await read(real));
  }
}

describe("the demo does what the database does", () => {
  const both = async (step: (store: ReturnType<typeof sqlStore>) => Promise<void>) => {
    await step(real);
    await step(demo);
    await compare();
  };
  const entry = (n: number, more: Row) => ({
    id: uuid(n), title: "Kape", amount: 100.05, type: "expense", category: "Food", date: "2027-01-04", note: "", account_id: uuid(1), ...more,
  });

  it("for entries that are added, edited, moved and deleted", async () => {
    await both((s) => s.insert("accounts", [
      { id: uuid(1), name: "GCash", type: "ewallet", balance: 1000.1 },
      { id: uuid(2), name: "Cash", type: "cash", balance: 50 },
    ]));
    await both((s) => s.insert("transactions", [entry(10, {}), entry(11, { type: "income", amount: 20 }), entry(12, { account_id: null })]));
    await both((s) => s.update("transactions", uuid(10), { amount: 60 }));
    await both((s) => s.update("transactions", uuid(10), { account_id: uuid(2) }));
    await both((s) => s.update("transactions", uuid(11), { type: "expense" }));
    await both((s) => s.update("accounts", uuid(1), { balance: 77 }));
    await both((s) => s.remove("transactions", [uuid(10), uuid(12)]));
    await both((s) => s.remove("accounts", [uuid(1)]));
  });

  it("and refuses the same entry twice", async () => {
    await both((s) => s.insert("transactions", [entry(20, { account_id: uuid(2) })]));
    for (const store of [real, demo]) {
      await expect(store.insert("transactions", [entry(20, { account_id: uuid(2) })])).rejects.toMatchObject({ code: "23505" });
    }
    await compare();
  });

  it("for a bill set back to a date that is already paid", async () => {
    const pay = { billId: uuid(30), due: "2027-01-06", accountId: uuid(2), amount: 10, date: "2027-01-06" };
    await both((s) => s.insert("bills", [
      { id: uuid(30), title: "Load", amount: 10, repeat: "weekly", due_date: "2027-01-06", due_day: 6, account_id: null },
    ]));
    await both(async (s) => expect(await s.payBill({ ...pay, id: uuid(31) })).toBe(true));
    await both((s) => s.update("bills", uuid(30), { due_date: "2027-01-06" }));
    await both(async (s) => expect(await s.payBill({ ...pay, id: uuid(32) })).toBe(false));
    // Now due on the 13th. Turned monthly from a screen that still shows the 6th.
    await both((s) => s.update("bills", uuid(30), { repeat: "monthly", title: "Load" }));
    expect((await demo.list("bills")).find((b) => b.id === uuid(30))).toMatchObject({ due_date: "2027-01-13", due_day: 13 });
    await both((s) => s.remove("bills", [uuid(30)]));
    await both((s) => s.remove("transactions", [uuid(31)]));
  });

  it("for a full month, and no peso is counted twice", async () => {
    const [bank, gcash, cash] = [uuid(31), uuid(32), uuid(33)];
    const entry2 = (n: number, day: number, title: string, amount: number, account: string, type = "expense") => ({
      id: uuid(n), title, amount, type, category: "Other", date: `2027-03-${String(day).padStart(2, "0")}`, note: "", account_id: account,
    });
    const pay = (id: number, bill: number, due: string, amount: number, date: string) => async (s: Omit<Store, "loadSettings" | "saveSettings">) => {
      const payment = { id: uuid(id), billId: uuid(bill), due, amount, date, accountId: bank };
      expect(await s.payBill(payment)).toBe(true);
      // Sent again after a lost answer, first with a wrong amount, and once more
      // from another phone.
      expect(await s.payBill({ ...payment, amount: amount + 5 })).toBe(true);
      expect(await s.payBill(payment)).toBe(true);
      expect(await s.payBill({ ...payment, id: uuid(id + 500) })).toBe(false);
    };

    await both((s) => s.insert("accounts", [
      { id: bank, name: "BPI", type: "bank", balance: 2000 },
      { id: gcash, name: "GCash", type: "ewallet", balance: 300.5 },
      { id: cash, name: "Cash", type: "cash", balance: 150 },
    ]));
    await both((s) => s.insert("bills", [
      { id: uuid(41), title: "Renta", amount: 5000, repeat: "monthly", due_date: "2027-03-31", due_day: 31, account_id: bank },
      { id: uuid(42), title: "Internet", amount: 1299, repeat: "monthly", due_date: "2027-03-05", due_day: 5, account_id: bank },
    ]));
    await both((s) => s.insert("transactions", [entry2(50, 1, "Sahod", 15000, bank, "income")]));
    // Bank to GCash with a fee, then out to cash.
    await both((s) => s.insert("transfers", [{ id: uuid(60), from_account: bank, to_account: gcash, amount: 3000, fee: 15, date: "2027-03-02", note: "" }]));
    await both((s) => s.insert("transfers", [{ id: uuid(61), from_account: gcash, to_account: cash, amount: 1000, fee: 0, date: "2027-03-03", note: "" }]));
    await both(pay(70, 42, "2027-03-05", 1299, "2027-03-05"));
    // Lent 500, got 200 and then 300 back. Borrowed 2,000, gave 750 back.
    await both((s) => s.insert("loans", [{ id: uuid(80), person: "Bea", direction: "owed_to_me", amount: 500, date: "2027-03-06", due_date: null, note: "", account_id: gcash }]));
    await both((s) => s.insert("loans", [{ id: uuid(81), person: "Kuya", direction: "i_owe", amount: 2000, date: "2027-03-07", due_date: null, note: "", account_id: cash }]));
    await both((s) => s.insert("loan_payments", [{ id: uuid(82), loan_id: uuid(80), amount: 200, date: "2027-03-10", account_id: gcash }]));
    await both((s) => s.insert("loan_payments", [{ id: uuid(83), loan_id: uuid(80), amount: 300, date: "2027-03-20", account_id: cash }]));
    await both((s) => s.insert("loan_payments", [{ id: uuid(84), loan_id: uuid(81), amount: 750, date: "2027-03-21", account_id: bank }]));
    for (const store of [real, demo]) {
      await expect(store.insert("loan_payments", [{ id: uuid(85), loan_id: uuid(80), amount: 0.01, date: "2027-03-22", account_id: cash }])).rejects.toMatchObject({ code: "23514" });
    }
    await both((s) => s.insert("transactions", Array.from({ length: 28 }, (_, i) => entry2(100 + i, i + 1, "Lunch", 85.25, i % 2 ? cash : gcash))));
    await both(pay(71, 41, "2027-03-31", 5000, "2027-03-31"));
    // A mistake: a transfer and a bill payment are taken back.
    await both((s) => s.insert("transfers", [{ id: uuid(62), from_account: cash, to_account: bank, amount: 40, fee: 5, date: "2027-03-30", note: "" }]));
    await both((s) => s.remove("transfers", [uuid(62)]));
    await both((s) => s.remove("transactions", [uuid(71)]));
    await both(pay(72, 41, "2027-03-31", 5000, "2027-03-31"));

    const mine = (await demo.list("transactions")).filter((t) => [bank, gcash, cash].includes(String(t.account_id)));
    const total = (type: string) =>
      Math.round(mine.filter((t) => t.type === type).reduce((sum, t) => sum + Number(t.amount) * 100, 0)) / 100;
    // Only the sahod came in. Only lunch, two bills and one fee went out.
    expect(total("income")).toBe(15000);
    expect(total("expense")).toBe(28 * 85.25 + 1299 + 5000 + 15);
    const balances = (await demo.list("accounts")).filter((a) => [bank, gcash, cash].includes(String(a.id)));
    const held = balances.reduce((sum, a) => sum + Number(a.balance), 0);
    // Start + in - out, plus the 1,250 still owed to Kuya. Bea paid it all back.
    expect(held).toBeCloseTo(2450.5 + 15000 - total("expense") + 1250, 2);

    await both((s) => s.remove("bills", [uuid(42)]));
    await both((s) => s.remove("loans", [uuid(80), uuid(81)]));
    await both((s) => s.remove("accounts", [bank]));
    await both((s) => s.remove("transfers", [uuid(60), uuid(61)]));
  });
});
