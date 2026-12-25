import { formatPeso } from "@/lib/money";
import type { Transaction } from "@/lib/types";

export default function TransactionAmount({
  transaction: { type, amount },
}: {
  transaction: Transaction;
}) {
  return (
    <p
      className={`text-sm font-semibold tabular-nums whitespace-nowrap ${
        type === "income" ? "text-blue-500" : "text-slate-900 dark:text-slate-50"
      }`}
    >
      {type === "income" ? "+" : "-"}
      {formatPeso(amount)}
    </p>
  );
}
