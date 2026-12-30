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
        type === "income" ? "text-blue-500" : "text-ink"
      }`}
    >
      {type === "income" ? "+" : "-"}
      {formatPeso(amount)}
    </p>
  );
}
