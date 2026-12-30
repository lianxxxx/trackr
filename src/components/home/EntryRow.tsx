import { transactionIcon } from "@/components/ui/categoryIcons";
import { formatPeso } from "@/lib/money";
import type { Transaction } from "@/lib/types";
import s from "./money.module.css";

/** One line of the list. `before` and `after` are for buttons. */
export default function EntryRow({
  entry: t,
  account,
  before,
  after,
  ...props
}: {
  entry: Transaction;
  account?: string;
  before?: React.ReactNode;
  after?: React.ReactNode;
} & React.ComponentProps<"li">) {
  return (
    <li {...props}>
      {before}
      <span aria-hidden className={s.icon}>
        {transactionIcon(t.category)}
      </span>
      <span className={s.entryText}>
        <span className={s.entryTitle}>{t.title}</span>
        <span className={s.entryMeta}>
          {[t.category, account, t.note].filter(Boolean).join(" · ")}
        </span>
      </span>
      <span className={s.entryAmount} data-type={t.type}>
        {t.type === "income" ? "+" : ""}
        {formatPeso(t.amount)}
      </span>
      {after}
    </li>
  );
}
