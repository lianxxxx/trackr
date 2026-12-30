"use client";

import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useStore } from "@/context/StoreContext";
import { useToast } from "@/context/ToastContext";
import { moveBalance } from "@/lib/balances";
import { friendlyError } from "@/lib/errors";
import { newId } from "@/lib/id";
import { rows } from "@/lib/rows";
import type { Account, Transaction } from "@/lib/types";

export type NewEntry = Omit<Transaction, "id">;

interface EntryValue {
  add: (entry: NewEntry) => void;
  /** The entry that can still be undone. */
  lastAdded: Transaction | null;
  undo: () => void;
  forgetLast: () => void;
  /** The entry that could not be saved, so nobody has to type it again. */
  failed: Transaction | null;
  retry: () => void;
  forgetFailed: () => void;
  /** Resolves once every entry so far is saved or taken back. */
  settled: () => Promise<unknown>;
  /** Goes up with every entry, so a list can show it. */
  count: number;
}

const EntryContext = createContext<EntryValue | null>(null);

/**
 * One line entries. They show right away and are saved behind the scenes. If
 * saving fails, the entry is taken back and the user is told.
 */
export function EntryProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { store } = useStore();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [lastAdded, setLastAdded] = useState<Transaction | null>(null);
  const [failed, setFailed] = useState<Transaction | null>(null);
  const [count, setCount] = useState(0);
  // Changes go one after the other, so an undo never overtakes its entry.
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const waiting = useRef(0);

  const show = useCallback(
    (entry: Transaction, direction: 1 | -1) => {
      const key = ["transactions", user.id];
      const old = queryClient.getQueryData<Transaction[]>(key);
      // Already shown, or already gone: the balance must not move twice.
      if (!old || old.some((t) => t.id === entry.id) === (direction === 1)) return;
      const rest = old.filter((t) => t.id !== entry.id);
      const newer = rest.filter((t) => t.date > entry.date);
      queryClient.setQueryData<Transaction[]>(
        key,
        direction === 1 ? [...newer, entry, ...rest.slice(newer.length)] : rest,
      );
      queryClient.setQueryData<Account[]>(
        ["accounts", user.id],
        (old) => old && moveBalance(old, entry, direction),
      );
    },
    [queryClient, user.id],
  );

  const change = useCallback(
    (entry: Transaction, direction: 1 | -1, save: () => Promise<void>) => {
      waiting.current += 1;
      // A reload that started before this would bring back the old numbers.
      // Stopping it also resets the data, so show the entry only after that.
      const shown = queryClient.cancelQueries().then(() => show(entry, direction));
      const saved = Promise.all([queue.current, shown]).then(save);
      queue.current = saved
        .catch((error) => {
          show(entry, direction === 1 ? -1 : 1);
          if (direction === 1) {
            setLastAdded((last) => (last?.id === entry.id ? null : last));
            setFailed(entry);
          }
          showToast("error", `${entry.title}: ${friendlyError(error)}`);
        })
        .then(() => {
          waiting.current -= 1;
          if (waiting.current === 0) return queryClient.invalidateQueries();
        });
    },
    [queryClient, show, showToast],
  );

  const save = useCallback(
    (entry: Transaction) => {
      setFailed((last) => (last?.id === entry.id ? null : last));
      change(entry, 1, () =>
        store
          .insert("transactions", [rows.transactions.toRow(entry)])
          .catch((error) => {
            // The try before this one did arrive. Only its answer was lost.
            if (error?.code !== "23505") throw error;
          }),
      );
      setLastAdded(entry);
      setCount((n) => n + 1);
    },
    [change, store],
  );
  const add = useCallback(
    (input: NewEntry) => save({ ...input, id: newId() }),
    [save],
  );
  // The same id, so an entry that did arrive is not saved twice.
  const retry = useCallback(() => failed && save(failed), [failed, save]);
  const forgetFailed = useCallback(() => setFailed(null), []);
  const settled = useCallback(() => queue.current, []);

  const undo = useCallback(() => {
    if (!lastAdded) return;
    setLastAdded(null);
    change(lastAdded, -1, () => store.remove("transactions", [lastAdded.id]));
  }, [change, lastAdded, store]);

  const forgetLast = useCallback(() => setLastAdded(null), []);

  const value = useMemo(
    () => ({ add, lastAdded, undo, forgetLast, failed, retry, forgetFailed, settled, count }),
    [add, lastAdded, undo, forgetLast, failed, retry, forgetFailed, settled, count],
  );
  return <EntryContext.Provider value={value}>{children}</EntryContext.Provider>;
}

export function useEntry(): EntryValue {
  const value = useContext(EntryContext);
  if (!value) throw new Error("useEntry must be used within EntryProvider");
  return value;
}
