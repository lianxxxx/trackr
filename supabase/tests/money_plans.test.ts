import { beforeAll, describe, expect, it } from "vitest";
import { addDays } from "@/lib/dates";
import { dueAfterPaying, type Bill } from "@/lib/schedule";
import { add, ANA, as, balance, BEN, NEW, newDb, OLD, readSql, type Db } from "./db";

const account = (name: string, amount = 1000) => ({ name, type: "bank", balance: amount });
const expense = { title: "Kape", amount: 100, type: "expense", category: "Food", date: "2027-01-04" };
const bill = { title: "Meralco", amount: 1850, repeat: "monthly", due_date: "2027-01-31", due_day: 31 };
const loan = { person: "Bea", direction: "owed_to_me", amount: 500, date: "2027-01-04" };

let pg: Db;
beforeAll(async () => {
  pg = await newDb();
});

describe("who can see and link what", () => {
  const TABLES = ["money_settings", "bills", "transfers", "loans", "loan_payments"];
  const ids: Record<string, string> = {};

  beforeAll(async () => {
    ids.bank = await add(pg, ANA, "accounts", account("Ana bank"));
    ids.gcash = await add(pg, ANA, "accounts", account("Ana GCash"));
    ids.bill = await add(pg, ANA, "bills", { ...bill, account_id: ids.bank });
    ids.transfer = await add(pg, ANA, "transfers", { from_account: ids.bank, to_account: ids.gcash, amount: 10, date: "2027-01-04" });
    ids.loan = await add(pg, ANA, "loans", loan);
    ids.payment = await add(pg, ANA, "loan_payments", { loan_id: ids.loan, amount: 10, date: "2027-01-05" });
    await as(pg, ANA, "insert into money_settings (user_id, pay_kind, pay_day_1) values ($1, 'monthly', 15)", [ANA]);
    ids.ben = await add(pg, BEN, "accounts", account("Ben bank"));
    ids.benLoan = await add(pg, BEN, "loans", loan);
  });

  it.each(TABLES)("%s: only the owner can read, change or delete", async (table) => {
    expect(await as(pg, ANA, `select * from ${table}`)).toHaveLength(1);
    expect(await as(pg, BEN, `select * from ${table} where user_id = $1`, [ANA])).toHaveLength(0);
    expect(await as(pg, BEN, `delete from ${table} where user_id = $1 returning user_id`, [ANA])).toHaveLength(0);
    await expect(as(pg, null, `select * from ${table}`)).rejects.toThrow(/permission denied/);
    const { rows } = await pg.query<{ on: boolean }>("select relrowsecurity as on from pg_class where relname = $1", [table]);
    expect(rows[0].on).toBe(true);
  });

  it("changing another user's bill or loan touches nothing", async () => {
    expect(await as(pg, BEN, "update bills set amount = 1 returning id")).toHaveLength(0);
    expect(await as(pg, BEN, "update loans set person = 'x' where id = $1 returning id", [ids.loan])).toHaveLength(0);
    expect(await as(pg, BEN, "update money_settings set set_aside = 1 returning user_id")).toHaveLength(0);
  });

  it("nobody can add a row in someone else's name", async () => {
    await expect(add(pg, BEN, "bills", { ...bill, user_id: ANA })).rejects.toThrow(/row-level security/);
    await expect(add(pg, BEN, "loans", { ...loan, user_id: ANA })).rejects.toThrow(/row-level security/);
    await expect(add(pg, BEN, "transfers", { user_id: ANA, from_account: ids.bank, to_account: ids.gcash, amount: 1, date: "2027-01-04" })).rejects.toThrow(/row-level security/);
    await expect(as(pg, BEN, "insert into money_settings (user_id, pay_kind, pay_day_1) values ($1, 'monthly', 1)", [ANA])).rejects.toThrow(/row-level security/);
    await expect(add(pg, BEN, "loan_payments", { user_id: ANA, loan_id: ids.loan, amount: 1, date: "2027-01-04" })).rejects.toThrow();
  });

  it("nobody can hand their row to someone else", async () => {
    await expect(as(pg, ANA, "update bills set user_id = $1", [BEN])).rejects.toThrow(/row-level security/);
  });

  it("nobody can link to someone else's account, bill, loan or transfer", async () => {
    const no = /row-level security|Loan not found/;
    await expect(add(pg, BEN, "bills", { ...bill, account_id: ids.bank })).rejects.toThrow(no);
    await expect(add(pg, BEN, "loans", { ...loan, account_id: ids.bank })).rejects.toThrow(no);
    await expect(add(pg, BEN, "transfers", { from_account: ids.ben, to_account: ids.bank, amount: 1, date: "2027-01-04" })).rejects.toThrow(no);
    await expect(add(pg, BEN, "transfers", { from_account: ids.bank, to_account: ids.ben, amount: 1, date: "2027-01-04" })).rejects.toThrow(no);
    await expect(add(pg, BEN, "loan_payments", { loan_id: ids.loan, amount: 1, date: "2027-01-04" })).rejects.toThrow(no);
    await expect(add(pg, BEN, "loan_payments", { loan_id: ids.benLoan, account_id: ids.bank, amount: 1, date: "2027-01-04" })).rejects.toThrow(no);
    await expect(add(pg, BEN, "transactions", { ...expense, bill_id: ids.bill })).rejects.toThrow(no);
    await expect(add(pg, BEN, "transactions", { ...expense, transfer_id: ids.transfer })).rejects.toThrow(no);
    await expect(as(pg, BEN, "select pay_bill($1, '2027-01-31', $2, 1, '2027-01-31')", [ids.bill, ids.ben])).rejects.toThrow(/Bill not found/);
    expect(await balance(pg, ids.bank)).toBe(990);
  });

  it("paying your own bill from someone else's account fails whole", async () => {
    const mine = await add(pg, BEN, "bills", bill);
    await expect(as(pg, BEN, "select pay_bill($1, '2027-01-31', $2, 1, '2027-01-31')", [mine, ids.bank])).rejects.toThrow(/row-level security/);
    const [{ due }] = await as(pg, BEN, "select due_date::text as due from bills where id = $1", [mine]);
    expect(due).toBe("2027-01-31");
  });

  it("logged-out visitors can't call the functions", async () => {
    await expect(as(pg, null, "select pay_bill($1, '2027-01-31', $2, 1, '2027-01-31')", [ids.bill, ids.bank])).rejects.toThrow(/permission denied/);
    await expect(as(pg, null, "select bill_due_after('weekly', '2027-01-31', 1, '2027-01-31')")).rejects.toThrow(/permission denied/);
  });

  it("amounts that already moved money can't be edited", async () => {
    for (const sql of ["update transfers set amount = 1", "update loans set amount = 1", "update loans set direction = 'i_owe'", "update loan_payments set amount = 1"]) {
      await expect(as(pg, ANA, sql), sql).rejects.toThrow(/permission denied/);
    }
    expect(await as(pg, ANA, "update loans set person = 'Bea R.', due_date = '2027-02-01', note = 'ok' returning id")).toHaveLength(1);
  });
});

describe("limits", () => {
  it("refuses bad bills, loans, transfers and paydays", async () => {
    const a = await add(pg, ANA, "accounts", account("Limits A"));
    const b = await add(pg, ANA, "accounts", account("Limits B"));
    const t = { from_account: a, to_account: b, amount: 1, date: "2027-01-04" };
    const bad: [string, Record<string, unknown>][] = [
      ["bills", { ...bill, title: "   " }],
      ["bills", { ...bill, title: "x".repeat(81) }],
      ["bills", { ...bill, amount: 0 }],
      ["bills", { ...bill, amount: -5 }],
      ["bills", { ...bill, amount: 1e9 }],
      ["bills", { ...bill, amount: "NaN" }],
      ["bills", { ...bill, repeat: "daily" }],
      ["bills", { ...bill, due_day: 32 }],
      ["bills", { ...bill, due_date: "0001-01-01" }],
      ["loans", { ...loan, person: "" }],
      ["loans", { ...loan, direction: "gift" }],
      ["loans", { ...loan, amount: 0 }],
      ["loans", { ...loan, note: "x".repeat(301) }],
      ["transfers", { ...t, to_account: a }],
      ["transfers", { ...t, to_account: null }],
      ["transfers", { ...t, amount: 0 }],
      ["transfers", { ...t, fee: -1 }],
      ["transfers", { ...t, fee: "NaN" }],
      ["transfers", { ...t, amount: "NaN" }],
      ["loans", { ...loan, amount: "NaN" }],
    ];
    for (const [table, row] of bad) {
      await expect(add(pg, ANA, table, row), JSON.stringify(row)).rejects.toThrow();
    }
    const settings = ["'monthly', null, null, null, null", "'monthly', 32, null, null, null", "'twice-monthly', 15, 15, null, null", "'twice-monthly', 15, null, null, null", "'weekly', null, null, 7, null", "'until', null, null, null, null", "'sometimes', 1, 2, 3, '2027-01-01'"];
    for (const values of settings) {
      await expect(as(pg, BEN, `insert into money_settings (user_id, pay_kind, pay_day_1, pay_day_2, pay_weekday, until_date) values ('${BEN}', ${values})`), values).rejects.toThrow(/money_settings_limits/);
    }
    expect([await balance(pg, a), await balance(pg, b)]).toEqual([1000, 1000]);
  });
});

describe("transfers", () => {
  it("moves money once, and only the fee is spending", async () => {
    const bank = await add(pg, ANA, "accounts", account("T bank", 1000.1));
    const gcash = await add(pg, ANA, "accounts", account("T gcash", 0));
    const id = await add(pg, ANA, "transfers", { from_account: bank, to_account: gcash, amount: 500.05, fee: 15, date: "2027-01-04" });
    expect([await balance(pg, bank), await balance(pg, gcash)]).toEqual([485.05, 500.05]);
    const fees = await as(pg, ANA, "select type, amount::float, account_id from transactions where transfer_id = $1", [id]);
    expect(fees).toEqual([{ type: "expense", amount: 15, account_id: bank }]);
    await as(pg, ANA, "delete from transfers where id = $1", [id]);
    expect([await balance(pg, bank), await balance(pg, gcash)]).toEqual([1000.1, 0]);
    expect(await as(pg, ANA, "select 1 from transactions where transfer_id = $1", [id])).toEqual([]);
  });

  it("still works after one of the accounts is deleted", async () => {
    const bank = await add(pg, ANA, "accounts", account("Gone"));
    const gcash = await add(pg, ANA, "accounts", account("Stays"));
    const id = await add(pg, ANA, "transfers", { from_account: bank, to_account: gcash, amount: 100, date: "2027-01-04" });
    await as(pg, ANA, "delete from accounts where id = $1", [bank]);
    expect(await balance(pg, gcash)).toBe(1100);
    await as(pg, ANA, "delete from transfers where id = $1", [id]);
    expect(await balance(pg, gcash)).toBe(1000);
  });
});

describe("utang", () => {
  it.each([
    ["owed_to_me", 500, 700],
    ["i_owe", 1500, 1300],
  ])("%s moves the account, never income or spending", async (direction, afterLoan, afterPart) => {
    const id = await add(pg, ANA, "accounts", account(`U ${direction}`));
    const before = await as(pg, ANA, "select count(*) from transactions");
    const l = await add(pg, ANA, "loans", { ...loan, direction, account_id: id });
    expect(await balance(pg, id)).toBe(afterLoan);
    const p = await add(pg, ANA, "loan_payments", { loan_id: l, amount: 200, date: "2027-01-05", account_id: id });
    expect(await balance(pg, id)).toBe(afterPart);
    await expect(add(pg, ANA, "loan_payments", { loan_id: l, amount: 300.01, date: "2027-01-06", account_id: id })).rejects.toThrow(/More than what is left/);
    await add(pg, ANA, "loan_payments", { loan_id: l, amount: 300, date: "2027-01-06", account_id: id });
    expect(await balance(pg, id)).toBe(1000);
    await as(pg, ANA, "delete from loan_payments where id = $1", [p]);
    expect(await balance(pg, id)).toBe(direction === "i_owe" ? 1200 : 800);
    // Deleting the loan takes back everything it did.
    await as(pg, ANA, "delete from loans where id = $1", [l]);
    expect(await balance(pg, id)).toBe(1000);
    expect(await as(pg, ANA, "select 1 from loan_payments where loan_id = $1", [l])).toEqual([]);
    expect(await as(pg, ANA, "select count(*) from transactions")).toEqual(before);
  });

  it("without an account it moves nothing", async () => {
    const total = () => pg.query("select sum(balance)::float as s from accounts").then((r) => r.rows);
    const before = await total();
    const l = await add(pg, ANA, "loans", loan);
    await add(pg, ANA, "loan_payments", { loan_id: l, amount: 500, date: "2027-01-05" });
    expect(await total()).toEqual(before);
  });

  it("the direction can't be faked on a payment", async () => {
    const id = await add(pg, ANA, "accounts", account("Fake"));
    const l = await add(pg, ANA, "loans", loan);
    await add(pg, ANA, "loan_payments", { loan_id: l, amount: 100, date: "2027-01-05", account_id: id, direction: "i_owe" });
    expect(await balance(pg, id)).toBe(1100);
  });
});

describe("sending the same entry again", () => {
  it("keeps one row and moves the money once", async () => {
    const a = await add(pg, ANA, "accounts", account("Again A"));
    const b = await add(pg, ANA, "accounts", account("Again B"));
    const l = await add(pg, ANA, "loans", loan);
    const id = "11111111-0000-4000-8000-000000000001";
    const rows: [string, Record<string, unknown>][] = [
      ["transactions", { ...expense, id, account_id: a }],
      ["transfers", { id, from_account: a, to_account: b, amount: 50, fee: 5, date: "2027-01-04" }],
      ["loans", { ...loan, id, account_id: a }],
      ["loan_payments", { id, loan_id: l, amount: 500, date: "2027-01-04", account_id: a }],
    ];
    for (const [table, row] of rows) {
      await add(pg, ANA, table, row);
      const now = await balance(pg, a);
      await expect(add(pg, ANA, table, row), table).rejects.toThrow(/duplicate key/);
      expect(await balance(pg, a), table).toBe(now);
    }
  });
});

describe("bills", () => {
  const pay = (id: string, due: string, from: string, date = due, amount = 1850) =>
    as<{ paid: boolean }>(pg, ANA, "select pay_bill($1, $2, $3, $4, $5) as paid", [id, due, from, amount, date]).then((r) => r[0].paid);
  const due = (id: string) =>
    as<{ due: string }>(pg, ANA, "select due_date::text as due from bills where id = $1", [id]).then((r) => r[0].due);

  it("Bayad na counts once, even when tapped twice", async () => {
    const from = await add(pg, ANA, "accounts", account("Bills", 5000));
    const id = await add(pg, ANA, "bills", { ...bill, account_id: from });
    expect(await pay(id, "2027-01-31", from)).toBe(true);
    expect(await pay(id, "2027-01-31", from)).toBe(false);
    expect(await balance(pg, from)).toBe(3150);
    expect(await due(id)).toBe("2027-02-28");
    // The 31st comes back after February.
    expect(await pay(id, "2027-02-28", from)).toBe(true);
    expect(await due(id)).toBe("2027-03-31");
    const paid = await as(pg, ANA, "select type, category, title from transactions where bill_id = $1", [id]);
    expect(paid).toEqual(Array(2).fill({ type: "expense", category: "Bills", title: "Meralco" }));
    // Even a hand-written insert can't settle the same due date twice.
    await expect(add(pg, ANA, "transactions", { ...expense, bill_id: id, bill_due: "2027-01-31" })).rejects.toThrow(/duplicate key/);
  });

  it("deleting the payment makes the bill unpaid again", async () => {
    const from = await add(pg, ANA, "accounts", account("Unpay", 5000));
    const id = await add(pg, ANA, "bills", bill);
    await pay(id, "2027-01-31", from, "2027-01-30");
    await as(pg, ANA, "delete from transactions where bill_id = $1", [id]);
    expect(await due(id)).toBe("2027-01-31");
    expect(await balance(pg, from)).toBe(5000);
    expect(await pay(id, "2027-01-31", from)).toBe(true);
  });

  it("is unpaid again even when the payment's date was edited first", async () => {
    const from = await add(pg, ANA, "accounts", account("Edited", 5000));
    const id = await add(pg, ANA, "bills", { ...bill, due_date: "2026-10-31" });
    await pay(id, "2026-10-31", from, "2027-01-04");
    expect(await due(id)).toBe("2027-01-31");
    await as(pg, ANA, "update transactions set date = '2026-12-30' where bill_id = $1", [id]);
    await as(pg, ANA, "delete from transactions where bill_id = $1", [id]);
    expect(await due(id)).toBe("2026-10-31");
  });

  it("a bill set back to a date that is already paid moves on, without a second payment", async () => {
    const from = await add(pg, ANA, "accounts", account("Set back", 5000));
    const id = await add(pg, ANA, "bills", bill);
    await pay(id, "2027-01-31", from);
    await as(pg, ANA, "update bills set due_date = '2027-01-31' where id = $1", [id]);
    expect(await pay(id, "2027-01-31", from)).toBe(false);
    expect(await due(id)).toBe("2027-02-28");
    expect(await balance(pg, from)).toBe(3150);
  });

  it("does nothing without the due date on the screen", async () => {
    const from = await add(pg, ANA, "accounts", account("Null", 5000));
    const id = await add(pg, ANA, "bills", bill);
    expect(await as(pg, ANA, "select pay_bill($1, null, $2, 10, '2027-01-31') as paid", [id, from])).toEqual([{ paid: false }]);
    expect(await balance(pg, from)).toBe(5000);
  });

  it("deleting an old payment or a changed bill leaves the due date alone", async () => {
    const from = await add(pg, ANA, "accounts", account("Old", 9000));
    const id = await add(pg, ANA, "bills", bill);
    await pay(id, "2027-01-31", from);
    await pay(id, "2027-02-28", from);
    await as(pg, ANA, "delete from transactions where bill_id = $1 and bill_due = '2027-01-31'", [id]);
    expect(await due(id)).toBe("2027-03-31");
    await as(pg, ANA, "update bills set due_date = '2027-04-15', due_day = 15 where id = $1", [id]);
    await as(pg, ANA, "delete from transactions where bill_id = $1", [id]);
    expect(await due(id)).toBe("2027-04-15");
  });

  it("a deleted bill keeps its payments", async () => {
    const from = await add(pg, ANA, "accounts", account("Kept", 5000));
    const id = await add(pg, ANA, "bills", bill);
    await pay(id, "2027-01-31", from);
    await as(pg, ANA, "delete from bills where id = $1", [id]);
    expect(await balance(pg, from)).toBe(3150);
  });

  it("moves due dates exactly like the app does", async () => {
    const cases: { repeat: Bill["repeat"]; dueDate: string; dueDay: number; today: string }[] = [];
    for (let i = 0; i < 1500; i++) {
      const dueDate = addDays("2027-01-01", (i * 37) % 1500);
      const day = Number(dueDate.slice(8));
      cases.push({
        repeat: (["weekly", "monthly", "yearly"] as const)[i % 3],
        dueDate,
        dueDay: day >= 28 ? day + (i % (32 - day)) : day,
        today: addDays(dueDate, ((i * 53) % 900) - 40),
      });
    }
    const { rows } = await pg.query<{ due: string }>(
      `select bill_due_after(c->>'repeat', (c->>'dueDate')::date, (c->>'dueDay')::int, (c->>'today')::date)::text as due
       from jsonb_array_elements($1::jsonb) with ordinality as x(c, n) order by n`,
      [JSON.stringify(cases)],
    );
    expect(rows.map((r) => r.due)).toEqual(cases.map((c) => dueAfterPaying(c, c.today)));
  });
});

describe("the live database", () => {
  // What the app that is live today sends and expects.
  const oldApp = async (live: Db) => {
    const acc = await add(live, ANA, "accounts", { name: "BPI", type: "bank", balance: 1000 });
    const t = await add(live, ANA, "transactions", { ...expense, note: "", account_id: acc });
    expect(await balance(live, acc)).toBe(900);
    await as(live, ANA, "update transactions set amount = 50 where id = $1 and user_id = $2", [t, ANA]);
    expect(await balance(live, acc)).toBe(950);
    await as(live, ANA, "delete from transactions where id = $1", [t]);
    expect(await balance(live, acc)).toBe(1000);
    const g = await add(live, ANA, "goals", { title: "Baguio", category: "travel", target_amount: 100, current_amount: 0, deadline: "2027-06-01" });
    await as(live, ANA, "update goals set current_amount = 50 where id = $1", [g]);
    await add(live, ANA, "insights", { data: "{}" });
    await as(live, ANA, "delete from accounts where id = $1", [acc]);
  };

  it("keeps every old row, and the old app still works on it", async () => {
    const live = await newDb(OLD);
    const acc = await add(live, ANA, "accounts", account("Live"));
    await add(live, ANA, "transactions", { ...expense, account_id: acc });
    await add(live, ANA, "transactions", expense);
    await add(live, BEN, "goals", { title: "PC", category: "gadget", target_amount: 9, deadline: null });
    const snapshot = async () =>
      Promise.all(
        ["id, user_id, name, type, balance from accounts", "id, title, amount, type, category, date, note, account_id from transactions", "* from goals"].map(
          async (q) => (await live.query(`select ${q} order by id`)).rows,
        ),
      );
    const before = await snapshot();
    // Pasted twice by accident is fine too.
    for (let i = 0; i < 2; i++) {
      for (const file of NEW) await live.exec(readSql(`migrations/${file}`));
    }
    expect(await snapshot()).toEqual(before);
    await oldApp(live);

    // The undo file puts it back, with the old rows untouched.
    await live.exec(readSql("undo/20261230000000_money_plans.sql"));
    const [accounts, transactions] = await snapshot();
    expect([accounts, transactions]).toEqual([before[0], before[1]]);
    await oldApp(live);
    await as(live, ANA, "select delete_my_account()");
    // And it can be run again after that.
    for (const file of NEW) await live.exec(readSql(`migrations/${file}`));
  });

  it("delete my account removes everything of one person and nothing else", async () => {
    const live = await newDb();
    for (const user of [ANA, BEN]) {
      const a = await add(live, user, "accounts", account("A", 9000));
      const b = await add(live, user, "accounts", account("B"));
      const id = await add(live, user, "bills", { ...bill, account_id: a });
      await as(live, user, "select pay_bill($1, '2027-01-31', $2, 10, '2027-01-31')", [id, a]);
      await add(live, user, "transfers", { from_account: a, to_account: b, amount: 5, fee: 1, date: "2027-01-04" });
      const l = await add(live, user, "loans", { ...loan, account_id: a });
      await add(live, user, "loan_payments", { loan_id: l, amount: 5, date: "2027-01-05", account_id: b });
      await as(live, user, "insert into money_settings (user_id, pay_kind, pay_weekday) values ($1, 'weekly', 5)", [user]);
    }
    await as(live, ANA, "select delete_my_account()");
    const { rows } = await live.query<{ t: string }>("select table_name as t from information_schema.columns where table_schema = 'public' and column_name = 'user_id'");
    expect(rows).toHaveLength(9);
    for (const { t } of rows) {
      const left = (await live.query<{ user_id: string }>(`select distinct user_id from ${t}`)).rows;
      expect(left.every((r) => r.user_id === BEN), t).toBe(true);
      if (!["goals", "insights"].includes(t)) expect(left, t).toHaveLength(1);
    }
    expect((await live.query("select * from auth.users")).rows).toEqual([{ id: BEN }]);
  });
});
