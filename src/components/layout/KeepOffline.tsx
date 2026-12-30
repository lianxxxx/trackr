"use client";

import { useEffect } from "react";
import { useBills } from "@/hooks/useBills";
import { useGoals } from "@/hooks/useGoals";
import { useLoans } from "@/hooks/useLoans";
import { useTransfers } from "@/hooks/useTransfers";

/**
 * Loads what the open page did not ask for yet, so every page has something to
 * show without signal. Also starts src/sw.js, which keeps the pages themselves.
 */
export default function KeepOffline() {
  useBills();
  useGoals();
  useLoans();
  useTransfers();
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    // Without it the app still works, only not without signal.
    void navigator.serviceWorker?.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
