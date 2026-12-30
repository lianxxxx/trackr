"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { useEntry } from "@/context/EntryContext";
import { useStore } from "@/context/StoreContext";
import { useToast } from "@/context/ToastContext";
import { newId } from "@/lib/id";
import { rows, type Row, type Table } from "@/lib/rows";

interface Config {
  table: Table;
  noun: { one: string; many: string };
  sort?: (rows: Row[]) => Row[];
}

const EMPTY: never[] = [];

/**
 * Loads and changes one table for the signed-in user. Results are cached, so
 * moving between pages is instant. add, edit and remove throw when they fail:
 * the open form or dialog shows the message and keeps what was typed.
 */
export function useCollection<T extends { id: string }>(config: Config) {
  const { table, noun, sort } = config;
  const { user } = useAuth();
  const { store } = useStore();
  const { showToast } = useToast();
  // A quick entry may still be on its way, and it can't be changed before that.
  const { settled } = useEntry();
  const queryClient = useQueryClient();
  const { fromRow, toRow } = rows[table] as unknown as {
    fromRow: (row: Row) => T;
    toRow: (item: Partial<T>) => Row;
  };

  const query = useQuery({
    queryKey: [table, user.id],
    queryFn: async () => {
      const list = await store.list(table);
      return (sort ? sort(list) : list).map(fromRow);
    },
  });

  // Balances depend on transactions, so refresh everything after a change.
  // The toast comes last, or an open form would cover it.
  const done = async (message: string) => {
    await queryClient.invalidateQueries();
    showToast("success", message);
  };

  const add = async (input: Omit<T, "id">) => {
    await store.insert(table, [toRow({ ...input, id: newId() } as T)]);
    await done(`${noun.one} added.`);
  };

  const edit = async (id: string, input: Partial<Omit<T, "id">>) => {
    await settled();
    await store.update(table, id, toRow(input as Partial<T>));
    await done(`${noun.one} updated.`);
  };

  const remove = async (ids: string[]) => {
    if (ids.length === 0) return;
    await settled();
    await store.remove(table, ids);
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
