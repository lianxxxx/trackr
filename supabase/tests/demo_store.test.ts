import { beforeAll, describe, expect, it } from "vitest";
import { createDemoStore } from "@/lib/demoStore";
import type { Row, Table } from "@/lib/rows";
import type { Store } from "@/lib/store";
import { ANA, as, newDb, type Db } from "./db";

// The demo copies what the database does. Every step here runs on both, and
// both must end up the same.

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

const sqlStore = (pg: Db): Pick<Store, "insert" | "update" | "remove" | "list"> => ({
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
  accounts: [], transactions: [], bills: [], goals: [], setAside: 0,
  schedule: { kind: "monthly", day: 15 },
});
let real: ReturnType<typeof sqlStore>;
beforeAll(async () => {
  real = sqlStore(await newDb());
});

const PLAIN: Record<string, string[]> = {
  accounts: ["id", "name", "balance"],
  transactions: ["id", "title", "amount", "type", "account_id"],
};
async function compare() {
  for (const [table, columns] of Object.entries(PLAIN)) {
    const read = async (store: Pick<Store, "list">) =>
      (await store.list(table as Table))
        .map((row: Row) => Object.fromEntries(columns.map((c) => [c, c === "amount" || c === "balance" ? Number(row[c]) : (row[c] ?? null)])))
        .sort((a, b) => String(a.id).localeCompare(String(b.id)));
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
});
