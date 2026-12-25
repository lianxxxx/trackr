"use client";

import { useSyncExternalStore } from "react";

const KEY = "sidebar-collapsed";
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useSidebarCollapsed() {
  const collapsed = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(KEY) === "true",
    () => false,
  );
  const toggle = () => {
    localStorage.setItem(KEY, String(!collapsed));
    listeners.forEach((listener) => listener());
  };
  return { collapsed, toggle };
}
