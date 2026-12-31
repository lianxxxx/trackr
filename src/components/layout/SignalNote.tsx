"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useSyncExternalStore } from "react";
import s from "@/components/home/money.module.css";
import { useEntry } from "@/context/EntryContext";
import { useStore } from "@/context/StoreContext";
import { useCopy } from "@/hooks/useCopy";

function watch(tell: () => void) {
  window.addEventListener("online", tell);
  window.addEventListener("offline", tell);
  return () => {
    window.removeEventListener("online", tell);
    window.removeEventListener("offline", tell);
  };
}

/** Says when there is no signal, and what has not been sent because of it. */
export default function SignalNote() {
  const copy = useCopy();
  const { demo } = useStore();
  const { waiting, kept, sendNow } = useEntry();
  const cache = useQueryClient().getQueryCache();
  // The phone can think it has signal while nothing gets through.
  const old = useSyncExternalStore(
    useCallback((tell) => cache.subscribe(tell), [cache]),
    () => cache.getAll().some(({ state }) => state.status === "error" && state.data !== undefined),
    () => false,
  );
  const online = useSyncExternalStore(watch, () => navigator.onLine, () => true);
  const text =
    waiting.length > 0
      ? copy.offline[kept ? "waiting" : "notKept"](waiting.length)
      : demo
        ? ""
        : !online
          ? copy.offline.none
          : old
            ? copy.offline.old
            : "";
  return (
    <div className={text ? s.saved : undefined}>
      <p role="status">{text}</p>
      {waiting.length > 0 && online && (
        <button type="button" className={s.undo} onClick={sendNow}>
          {copy.offline.send}
        </button>
      )}
    </div>
  );
}
