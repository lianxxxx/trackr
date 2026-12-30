"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { useEntry } from "@/context/EntryContext";
import { useStore } from "@/context/StoreContext";
import type { Attempt } from "@/hooks/useForm";
import { useToast } from "@/context/ToastContext";
import { rows, type Row, type Table } from "@/lib/rows";

interface Config {
  table: Table;
  noun: { one: string; many: string };
  /** The words after a change, when they are not in English. */
  said?: { added: string; updated: string; deleted: string };
  sort?: (rows: Row[]) => Row[];
}

const EMPTY: never[] = [];

/** The button that opened a form can be gone after saving. Keyboard users then
 * go on from the page instead of from the very top. */
export function keepFocus() {
  if (document.activeElement === document.body) {
    document.getElementById("content")?.focus({ preventScroll: true });
  }
}

/**
 * Loads and changes one table for the signed-in user. Results are cached, so
 * moving between pages is instant. add, edit and remove throw when they fail:
 * the open form or dialog shows the message and keeps what was typed.
 */
export function useCollection<T extends { id: string }>(config: Config) {
  const { table, noun, said, sort } = config;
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
      // The database does not know about unsent entries, so its numbers would be
      // wrong. Keep the ones on the screen until those are sent.
      if (table === "transactions" || table === "accounts") await settled();
      const list = await store.list(table);
      return (sort ? sort(list) : list).map(fromRow);
    },
  });

  // Balances depend on transactions, so refresh everything after a change.
  // The toast comes last, or an open form would cover it.
  const done = async (message: string) => {
    await queryClient.invalidateQueries();
    keepFocus();
    showToast("success", message);
  };

  const add = async (input: Omit<T, "id">, { id, again }: Attempt) => {
    // The try before this one may have been saved, with only its answer lost.
    // Take that one out first, so what is on the form now is saved once.
    if (again) await store.remove(table, [id]);
    await store.insert(table, [toRow({ ...input, id } as T)]);
    await done(said?.added ?? `${noun.one} added.`);
  };

  const edit = async (id: string, input: Partial<Omit<T, "id">>) => {
    await settled();
    await store.update(table, id, toRow(input as Partial<T>));
    await done(said?.updated ?? `${noun.one} updated.`);
  };

  const remove = async (ids: string[]) => {
    if (ids.length === 0) return;
    await settled();
    await store.remove(table, ids);
    await done(
      said ? said.deleted : ids.length === 1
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
