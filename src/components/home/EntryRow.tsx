import { transactionIcon } from "@/components/ui/categoryIcons";
import IconTile from "@/components/ui/IconTile";
import { useEntry } from "@/context/EntryContext";
import { useCopy } from "@/hooks/useCopy";
import { formatDate } from "@/lib/dates";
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
  const copy = useCopy();
  const { waiting } = useEntry();
  return (
    <li {...props}>
      {before}
      <IconTile size="sm">{transactionIcon(t.category)}</IconTile>
      <span className={s.entryText}>
        <span className={s.entryTitle}>{t.title}</span>
        <span className={s.entryMeta}>
          {[t.category, formatDate(t.date), account, t.note].filter(Boolean).join(" · ")}
        </span>
        {waiting.some((item) => item.id === t.id) && (
          <span className={s.unsent}>{copy.offline.unsent}</span>
        )}
      </span>
      <span className={s.entryAmount} data-type={t.type}>
        {t.type === "income" ? "+" : "-"}
        {formatPeso(t.amount)}
      </span>
      {after}
    </li>
  );
}
