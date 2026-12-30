"use client";

import { useStore } from "@/context/StoreContext";
import { moreItems } from "@/lib/navItems";


/** Settings is about a real login, so the demo has none. */
export function useMoreItems() {
  const { demo } = useStore();
  return demo ? moreItems.filter((i) => i.href !== "/settings") : moreItems;
}
