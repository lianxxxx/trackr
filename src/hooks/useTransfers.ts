"use client";

import { useCollection } from "@/hooks/useCollection";
import type { Transfer } from "@/lib/types";

export function useTransfers() {
  const { items, ...rest } = useCollection<Transfer>({
    table: "transfers",
  });
  return { transfers: items, ...rest };
}
