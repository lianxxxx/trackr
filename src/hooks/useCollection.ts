"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { fetchAll } from "@/lib/fetchAll";
import { supabase } from "@/lib/supabase";

type Row = Record<string, unknown>;

interface Config<T, Input> {
  table: "transactions" | "accounts" | "goals";
  noun: { one: string; many: string };
  orderBy: string;
  fromRow: (row: Row) => T;
  toRow: (input: Partial<Input>) => Row;
  sort?: (rows: Row[]) => Row[];
}

const EMPTY: never[] = [];

/**
 * Loads and changes one table for the signed-in user. Results are cached, so
 * moving between pages is instant. add, edit and remove throw when they fail:
 * the open form or dialog shows the message and keeps what was typed.
 */
export function useCollection<T, Input>(config: Config<T, Input>) {
  const { table, noun, orderBy, fromRow, toRow, sort } = config;
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: [table, user.id],
    queryFn: async () => {
      const rows = await fetchAll((from, to) =>
        supabase
          .from(table)
          .select("*")
          .eq("user_id", user.id)
          .order(orderBy, { ascending: false })
          .order("id")
          .range(from, to),
      );
      return (sort ? sort(rows) : rows).map(fromRow);
    },
  });

  // Balances depend on transactions, so refresh everything after a change.
  // The toast comes last, or an open form would cover it.
  const done = async (message: string) => {
    await queryClient.invalidateQueries();
    showToast("success", message);
  };

  const add = async (input: Input) => {
    const { error } = await supabase
      .from(table)
      .insert({ ...toRow(input), user_id: user.id });
    if (error) throw error;
    await done(`${noun.one} added.`);
  };

  const edit = async (id: string, input: Partial<Input>) => {
    const { error } = await supabase
      .from(table)
      .update(toRow(input))
      .eq("id", id)
      .eq("user_id", user.id);
    if (error) throw error;
    await done(`${noun.one} updated.`);
  };

  const remove = async (ids: string[]) => {
    if (ids.length === 0) return;
    // Ids travel in the URL, so send them in batches to keep it short.
    for (let i = 0; i < ids.length; i += 100) {
      const { error } = await supabase
        .from(table)
        .delete()
        .in("id", ids.slice(i, i + 100))
        .eq("user_id", user.id);
      if (error) throw error;
    }
    await done(
      ids.length === 1
        ? `${noun.one} deleted.`
        : `${ids.length} ${noun.many} deleted.`,
    );
  };

  return {
    items: query.data ?? (EMPTY as T[]),
    loading: query.isPending,
    // Only block the page when there is nothing cached to show.
    failed: query.isError && !query.data,
    retry: () => void query.refetch(),
    add,
    edit,
    remove,
  };
}
