"use client";

import { useCollection } from "@/hooks/useCollection";
import { copy } from "@/lib/copy";
import type { Transfer } from "@/lib/types";

export function useTransfers() {
  const { items, ...rest } = useCollection<Transfer>({
    table: "transfers",
    noun: { one: "Transfer", many: "transfers" },
    said: copy.lipat.said,
  });
  return { transfers: items, ...rest };
}
