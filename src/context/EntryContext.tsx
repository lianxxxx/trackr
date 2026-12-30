"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAuth } from "@/context/AuthContext";
import { useStore } from "@/context/StoreContext";
import { useToast } from "@/context/ToastContext";
import { moveBalance } from "@/lib/balances";
import { friendlyError, NO_SIGNAL } from "@/lib/errors";
import { newId } from "@/lib/id";
import { wasRefused, type Unsent } from "@/lib/outbox";
import { rows } from "@/lib/rows";
import type { Account, Transaction } from "@/lib/types";

export type NewEntry = Omit<Transaction, "id">;

/** How often to try again while something is waiting. */
const RETRY_MS = 20_000;
const SLOW_MS = 4_000;

interface EntryValue {
  add: (entry: NewEntry) => void;
  /** The entry that can still be undone. */
  lastAdded: Transaction | null;
  undo: () => void;
  forgetLast: () => void;
  /** The entry the database refused, so nobody has to type it again. */
  failed: Transaction | null;
  retry: () => void;
  forgetFailed: () => void;
  /** Entries on this phone that could not be sent yet. */
  waiting: Unsent[];
  /** False when this browser can't keep them after it closes. */
  kept: boolean;
  sendNow: () => void;
  /** Resolves once every entry so far is in the database. Throws without signal. */
  settled: () => Promise<void>;
  /** Goes up with every entry, so a list can show it. */
  count: number;
}

const EntryContext = createContext<EntryValue | null>(null);

/** Two tabs must not send the same entry and its undo at the same time. */
const alone = async (work: () => Promise<void>) => {
  await (navigator.locks ? navigator.locks.request("trackr-outbox", work) : work());
};

/**
 * One line entries. Each one is first kept on this phone, then shown, then sent.
 * Without signal it waits here, also when the browser is closed. If the database
 * refuses it, it is taken back and the user is told.
 */
export function EntryProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { store, outbox } = useStore();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [lastAdded, setLastAdded] = useState<Transaction | null>(null);
  const [unsent, setUnsent] = useState<Unsent[]>([]);
  // A normal send takes a moment. Only say "not sent" after one did not work.
  const [stuck, setStuck] = useState(false);
  const [kept, setKept] = useState(true);
  const [count, setCount] = useState(0);
  const puts = useRef<Promise<unknown>>(Promise.resolve());
  // Changes go one after the other, so an undo never overtakes its entry.
  const queue = useRef<Promise<unknown>>(Promise.resolve());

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

  const send = useCallback(
    async ({ entry, undo }: Unsent) => {
      if (undo) return store.remove("transactions", [entry.id]);
      try {
        await store.insert("transactions", [rows.transactions.toRow(entry)]);
      } catch (error) {
        // The try before this one did arrive. Only its answer was lost.
        if ((error as { code?: string } | null)?.code !== "23505") throw error;
      }
    },
    [store],
  );

  /** Sends everything that waits, oldest first. */
  const flush = useCallback(() => {
    const run = async () => {
      let changed = false;
      let noSignal = !navigator.onLine;
      // On a weak signal, or while an old login is renewed, one try can take half
      // a minute. Say that it is waiting before that.
      const slow = setTimeout(() => setStuck(true), SLOW_MS);
      await alone(async () => {
        if (noSignal) return;
        for (const item of await outbox.all()) {
          if (item.refused) {
            // Another tab was told no. This one may still show it. Unless the user
            // just asked to send it again.
            await puts.current;
            const now = (await outbox.all()).find((i) => i.id === item.id);
            if (now?.refused) show(item.entry, -1);
            continue;
          }
          try {
            await send(item);
            await outbox.drop(item);
            changed = true;
          } catch (error) {
            if (!wasRefused(error)) {
              noSignal = true;
              return;
            }
            show(item.entry, item.undo ? 1 : -1);
            await outbox.drop(item, item.undo ? undefined : { ...item, refused: true });
            changed = true;
            setLastAdded((last) => (last?.id === item.id ? null : last));
            showToast("error", `${item.entry.title}: ${friendlyError(error)}`);
          }
        }
      }).finally(() => clearTimeout(slow));
      setStuck(noSignal);
      setUnsent(await outbox.all());
      // Not awaited: loading waits for this queue.
      if (changed && !noSignal) void queryClient.invalidateQueries();
    };
    queue.current = queue.current.then(run).catch(() => setStuck(true));
    return queue.current;
  }, [outbox, queryClient, send, show, showToast]);

  const change = useCallback(
    (item: Unsent) => {
      // Kept on this phone right away, not after what is being sent now: that can
      // take long, and closing the app must be safe.
      puts.current = puts.current.then(async () => {
        if (!(await outbox.put(item))) setKept(false);
        setUnsent(await outbox.all());
      });
      // A reload that started before this would bring back the old numbers.
      // Stopping it also resets the data, so show the entry only after that.
      const keys = [["transactions", user.id], ["accounts", user.id]];
      const shown = Promise.all(
        keys.map((queryKey) => queryClient.cancelQueries({ queryKey })),
      ).then(() => show(item.entry, item.undo ? -1 : 1));
      queue.current = Promise.all([queue.current, puts.current, shown]);
      void flush();
      // Stopped before the first answer: load it again, or it would wait forever.
      void shown.then(() => {
        for (const queryKey of keys) {
          if (!queryClient.getQueryData(queryKey)) void queryClient.invalidateQueries({ queryKey });
        }
      });
    },
    [flush, outbox, queryClient, show, user.id],
  );

  const save = useCallback(
    (entry: Transaction) => {
      change({ id: entry.id, userId: user.id, entry });
      setLastAdded(entry);
      setCount((n) => n + 1);
    },
    [change, user.id],
  );
  const add = useCallback((input: NewEntry) => save({ ...input, id: newId() }), [save]);

  const undo = useCallback(() => {
    if (!lastAdded) return;
    setLastAdded(null);
    change({ id: lastAdded.id, userId: user.id, entry: lastAdded, undo: true });
  }, [change, lastAdded, user.id]);
  const forgetLast = useCallback(() => setLastAdded(null), []);

  const refused = unsent.find((item) => item.refused);
  // The same id, so an entry that did arrive is not saved twice.
  const retry = useCallback(() => refused && save(refused.entry), [refused, save]);
  const forgetFailed = useCallback(() => {
    if (!refused) return;
    void outbox.drop(refused).then(async () => setUnsent(await outbox.all())).catch(() => {});
  }, [outbox, refused]);

  const settled = useCallback(async () => {
    await queue.current;
    const left = async () => (await outbox.all()).some((item) => !item.refused);
    if (await left()) await flush();
    if (await left()) throw new TypeError(NO_SIGNAL);
  }, [flush, outbox]);

  // Entries from before the app was closed: show them, then send them.
  useEffect(() => {
    let gone = false;
    void outbox.all().then((items) => {
      if (gone || items.length === 0) return;
      for (const item of items) {
        if (!item.refused) show(item.entry, item.undo ? -1 : 1);
      }
      setUnsent(items);
      void flush();
    });
    return () => {
      gone = true;
    };
  }, [flush, outbox, show]);

  const waiting = useMemo(
    () => (stuck ? unsent.filter((item) => !item.refused) : []),
    [stuck, unsent],
  );
  const isWaiting = waiting.length > 0;
  useEffect(() => {
    if (!isWaiting) return;
    const again = () => {
      if (document.visibilityState === "visible" && navigator.onLine) void flush();
    };
    const timer = setInterval(again, RETRY_MS);
    window.addEventListener("online", again);
    document.addEventListener("visibilitychange", again);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", again);
      document.removeEventListener("visibilitychange", again);
    };
  }, [flush, isWaiting]);

  const failed = refused?.entry ?? null;
  const value = useMemo(
    () => ({
      add, lastAdded, undo, forgetLast, failed, retry, forgetFailed,
      waiting, kept, sendNow: () => void flush(), settled, count,
    }),
    [add, lastAdded, undo, forgetLast, failed, retry, forgetFailed, waiting, kept, flush, settled, count],
  );
  return <EntryContext.Provider value={value}>{children}</EntryContext.Provider>;
}

export function useEntry(): EntryValue {
  const value = useContext(EntryContext);
  if (!value) throw new Error("useEntry must be used within EntryProvider");
  return value;
}
