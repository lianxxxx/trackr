"use client";

import { useCollection } from "@/hooks/useCollection";
import { copy } from "@/lib/copy";
import type { Bill } from "@/lib/schedule";

export type BillInput = Omit<Bill, "id">;

export function useBills() {
  const { items, ...rest } = useCollection<Bill>({
    table: "bills",
    noun: { one: "Bill", many: "bills" },
    said: copy.bills.said,
  });
  return { bills: items, ...rest };
}
