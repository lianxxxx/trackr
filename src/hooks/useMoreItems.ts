"use client";

import { useStore } from "@/context/StoreContext";
import { moreItems } from "@/lib/navItems";

/** These need a login. */
const NOT_IN_DEMO = ["/insights", "/settings"];

export function useMoreItems() {
  const { demo } = useStore();
  return demo ? moreItems.filter((i) => !NOT_IN_DEMO.includes(i.href)) : moreItems;
}
