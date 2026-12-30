import type { MoneyData } from "@/lib/demo";
import { newId } from "@/lib/id";
import { sumPesos } from "@/lib/money";
import { rows as map, settings, type Row, type Table } from "@/lib/rows";
import { dueAfterPaying } from "@/lib/schedule";
import type { Store } from "@/lib/store";

/**
 * The demo's own little database. It lives in this tab and does what the
 * triggers in supabase/migrations do. The two are compared in a test.
 */
export function createDemoStore(start: MoneyData): Store {
  let tick = Date.now();
  const stamped = (list: Row[]): Row[] =>
    list.map((row) => ({ ...row, created_at: new Date(tick--).toISOString() }));
  const tables: Record<Table, Row[]> = {
    transactions: stamped(
      start.transactions.map((t) => ({
        ...map.transactions.toRow(t),
        bill_id: t.billId ?? null,
      })),
    ),
    accounts: stamped(start.accounts.map(map.accounts.toRow)),
    goals: stamped(start.goals.map(map.goals.toRow)),
    bills: stamped(start.bills.map(map.bills.toRow)),
    transfers: stamped(start.transfers.map(map.transfers.toRow)),
    loans: stamped(start.loans.map(map.loans.toRow)),
    loan_payments: stamped(start.loanPayments.map(map.loan_payments.toRow)),
  };
  let pay: Row | null = settings.toRow(start);
  let added = Date.now();

  const move = (accountId: unknown, change: number) => {
    const account = tables.accounts.find((a) => a.id === accountId);
    if (account) account.balance = sumPesos([Number(account.balance), change]);
  };
  const find = (table: Table, id: unknown) =>
    tables[table].find((row) => row.id === id);
  /** Moves the balances for one row: 1 when it is added, -1 when it goes. */
  const apply = (table: Table, row: Row, sign: 1 | -1) => {
    const amount = sign * Number(row.amount);
    if (table === "transactions") {
      move(row.account_id, row.type === "income" ? amount : -amount);
    } else if (table === "transfers") {
      move(row.from_account, -amount);
      move(row.to_account, amount);
    } else if (table === "loans") {
      move(row.account_id, row.direction === "i_owe" ? amount : -amount);
    } else if (table === "loan_payments") {
      const lent = find("loans", row.loan_id)?.direction === "owed_to_me";
      move(row.account_id, lent ? amount : -amount);
    }
  };
  const insertOne = (table: Table, row: Row) => {
    const saved: Row = { id: newId(), created_at: new Date(added++).toISOString(), ...row };
    if (find(table, saved.id)) throw { code: "23505" };
    if (table === "loan_payments") {
      const paid = tables.loan_payments
        .filter((p) => p.loan_id === row.loan_id)
        .map((p) => Number(p.amount));
      const loan = find("loans", row.loan_id);
      if (sumPesos([...paid, Number(row.amount)]) > Number(loan?.amount ?? 0)) {
        throw { code: "23514" };
      }
    }
    tables[table].unshift(saved);
    apply(table, saved, 1);
    if (table === "transfers" && Number(saved.fee) > 0) {
      insertOne("transactions", {
        title: "Transfer fee",
        amount: saved.fee,
        type: "expense",
        category: "Fees",
        date: saved.date,
        note: "",
        account_id: saved.from_account,
        transfer_id: saved.id,
      });
    }
  };
  const removeOne = (table: Table, row: Row) => {
    const linked = (other: Table, column: string) =>
      tables[other].filter((r) => r[column] === row.id);
    if (table === "loans") {
      linked("loan_payments", "loan_id").forEach((p) => removeOne("loan_payments", p));
    }
    if (table === "transfers") {
      linked("transactions", "transfer_id").forEach((t) => removeOne("transactions", t));
    }
    if (table === "bills") {
      linked("transactions", "bill_id").forEach((t) => (t.bill_id = null));
    }
    if (table === "accounts") {
      for (const other of Object.keys(tables) as Table[]) {
        for (const column of ["account_id", "from_account", "to_account"]) {
          linked(other, column).forEach((r) => (r[column] = null));
        }
      }
    }
    apply(table, row, -1);
    tables[table] = tables[table].filter((r) => r !== row);
    // The bill is unpaid again, unless it was changed or paid since.
    const bill = table === "transactions" && find("bills", row.bill_id);
    if (bill && row.bill_due && bill.due_date === row.bill_next) {
      bill.due_date = row.bill_due;
    }
  };

  return {
    list: async (table) => tables[table].map((row) => ({ ...row })),
    insert: async (table, list) => list.forEach((row) => insertOne(table, row)),
    update: async (table, id, changes) => {
      const row = find(table, id);
      if (!row) return;
      apply(table, row, -1);
      const before = { ...row };
      Object.assign(row, changes);
      if (
        table === "bills" &&
        before.repeat === "weekly" &&
        row.repeat !== "weekly" &&
        row.due_date === before.due_date
      ) {
        row.due_day = Number(String(row.due_date).slice(8));
      }
      apply(table, row, 1);
    },
    remove: async (table, ids) => {
      for (const id of ids) {
        const row = find(table, id);
        if (row) removeOne(table, row);
      }
    },
    payBill: async ({ id, billId, due, amount, date, accountId }) => {
      const row = find("bills", billId);
      if (!row) throw { code: "42501" };
      const before = find("transactions", id);
      if (before && before.bill_id === billId) {
        apply("transactions", before, -1);
        Object.assign(before, { amount, date, account_id: accountId });
        apply("transactions", before, 1);
        return true;
      }
      if (row.due_date !== due) return false;
      const bill = map.bills.fromRow(row);
      const next = dueAfterPaying(bill, date);
      // Set back by hand to a date that is already paid.
      if (tables.transactions.some((t) => t.bill_id === billId && t.bill_due === due)) {
        row.due_date = next;
        return false;
      }
      insertOne("transactions", {
        id,
        title: bill.title,
        amount,
        type: "expense",
        category: "Bills",
        date,
        note: "",
        account_id: accountId,
        bill_id: billId,
        bill_due: due,
        bill_next: next,
      });
      row.due_date = next;
      return true;
    },
    loadSettings: async () => pay,
    saveSettings: async (row) => {
      pay = { ...pay, ...row };
    },
  };
}
