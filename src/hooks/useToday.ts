"use client";

import { useSyncExternalStore } from "react";
import { todayISO } from "@/lib/dates";

function subscribe(check: () => void) {
  const timer = setInterval(check, 30_000);
  // Timers sleep while the phone is locked.
  document.addEventListener("visibilitychange", check);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", check);
  };
}

const now = () => todayISO();

/** Today in Philippine time. Moves on by itself when midnight passes. */
export function useToday(): string {
  return useSyncExternalStore(subscribe, now, now);
}
