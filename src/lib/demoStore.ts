import type { MoneyData } from "@/lib/demo";
import { newId } from "@/lib/id";
import { sumPesos } from "@/lib/money";
import { rows as map, settings, type Row, type Table } from "@/lib/rows";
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
  };
  let pay: Row | null = settings.toRow(start);
  let added = Date.now();

  const move = (accountId: unknown, change: number) => {
    const account = tables.accounts.find((a) => a.id === accountId);
    if (account) account.balance = sumPesos([Number(account.balance), change]);
  };
  const apply = (table: Table, row: Row, sign: 1 | -1) => {
    if (table !== "transactions") return;
    move(row.account_id, sign * Number(row.amount) * (row.type === "income" ? 1 : -1));
  };

  return {
    list: async (table) => tables[table].map((row) => ({ ...row })),
    insert: async (table, list) => {
      if (list.some((row) => tables[table].some((old) => old.id === row.id))) {
        throw { code: "23505" };
      }
      for (const row of list) {
        const saved = { id: newId(), created_at: new Date(added++).toISOString(), ...row };
        tables[table].unshift(saved);
        apply(table, saved, 1);
      }
    },
    update: async (table, id, changes) => {
      const row = tables[table].find((r) => r.id === id);
      if (!row) return;
      apply(table, row, -1);
      Object.assign(row, changes);
      apply(table, row, 1);
    },
    remove: async (table, ids) => {
      const gone = tables[table].filter((row) => ids.includes(String(row.id)));
      tables[table] = tables[table].filter((row) => !gone.includes(row));
      for (const row of gone) {
        apply(table, row, -1);
        if (table !== "accounts") continue;
        for (const list of [tables.transactions, tables.bills]) {
          for (const linked of list) {
            if (linked.account_id === row.id) linked.account_id = null;
          }
        }
      }
    },
    loadSettings: async () => pay,
    saveSettings: async (row) => {
      pay = { ...pay, ...row };
    },
  };
}
