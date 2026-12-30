"use client";

import { useCollection } from "@/hooks/useCollection";
import type { Transfer } from "@/lib/types";

export function useTransfers() {
  const { items, ...rest } = useCollection<Transfer>({
    table: "transfers",
    noun: { one: "Transfer", many: "transfers" },
  });
  return { transfers: items, ...rest };
}
