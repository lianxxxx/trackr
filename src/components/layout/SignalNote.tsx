"use client";

import { useSyncExternalStore } from "react";
import s from "@/components/home/money.module.css";
import { useEntry } from "@/context/EntryContext";
import { useStore } from "@/context/StoreContext";
import { copy } from "@/lib/copy";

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
  const { demo } = useStore();
  const { waiting, sendNow } = useEntry();
  const online = useSyncExternalStore(watch, () => navigator.onLine, () => true);
  const text =
    waiting.length > 0
      ? copy.offline.waiting(waiting.length)
      : online || demo
        ? ""
        : copy.offline.none;
  return (
    <div lang="fil" className={text ? s.saved : undefined}>
      <p role="status">{text}</p>
      {waiting.length > 0 && online && (
        <button type="button" className={s.undo} onClick={sendNow}>
          {copy.offline.send}
        </button>
      )}
    </div>
  );
}
