import { fetchAll } from "@/lib/fetchAll";
import type { Table } from "@/lib/rows";
import type { Store } from "@/lib/store";
import { supabase } from "@/lib/supabase";

const ORDER: Record<Table, string> = {
  transactions: "date",
  accounts: "created_at",
  goals: "created_at",
  bills: "due_date",
  transfers: "date",
  loans: "date",
  loan_payments: "date",
};

const check = ({ error }: { error: unknown }) => {
  if (error) throw error;
};

/** The database. Row level security there is what keeps users apart. */
export const liveStore = (userId: string): Store => ({
  list: (table) =>
    fetchAll((from, to) =>
      supabase
        .from(table)
        .select("*")
        .eq("user_id", userId)
        .order(ORDER[table], { ascending: false })
        .order("id")
        .range(from, to),
    ),
  insert: async (table, rows) =>
    check(
      await supabase
        .from(table)
        .insert(rows.map((row) => ({ ...row, user_id: userId }))),
    ),
  update: async (table, id, changes) =>
    check(
      await supabase
        .from(table)
        .update(changes)
        .eq("id", id)
        .eq("user_id", userId),
    ),
  remove: async (table, ids) => {
    // Ids travel in the URL, so send them in batches to keep it short.
    for (let i = 0; i < ids.length; i += 100) {
      check(
        await supabase
          .from(table)
          .delete()
          .in("id", ids.slice(i, i + 100))
          .eq("user_id", userId),
      );
    }
  },
  payBill: async ({ id, billId, due, amount, date, accountId }) => {
    const { data, error } = await supabase.rpc("pay_bill", {
      p_id: id,
      p_bill: billId,
      p_due: due,
      p_amount: amount,
      p_date: date,
      p_account: accountId,
    });
    if (error) throw error;
    return data === true;
  },
  loadSettings: async () => {
    const { data, error } = await supabase
      .from("money_settings")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw error;
    return data;
  },
  saveSettings: async (row) =>
    check(
      await supabase
        .from("money_settings")
        .upsert({ ...row, user_id: userId }),
    ),
});
