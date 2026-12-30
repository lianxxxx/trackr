"use client";

import { useState } from "react";
import EntryRow from "@/components/home/EntryRow";
import s from "@/components/home/money.module.css";
import TransactionModal from "@/components/modals/TransactionModal";
import TransactionFilters, {
  applyFilters,
  NO_FILTERS,
} from "@/components/transactions/TransactionFilters";
import ActionMenu from "@/components/ui/ActionMenu";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import ErrorFallback from "@/components/ui/ErrorFallback";
import PageSkeleton from "@/components/ui/PageSkeleton";
import SelectCircle from "@/components/ui/SelectCircle";
import SelectionBar from "@/components/ui/SelectionBar";
import { useEntry } from "@/context/EntryContext";
import { useAccounts } from "@/hooks/useAccounts";
import { useBulkSelect } from "@/hooks/useBulkSelect";
import { useToday } from "@/hooks/useToday";
import { useTransactions } from "@/hooks/useTransactions";
import { copy } from "@/lib/copy";
import { addDays } from "@/lib/dates";
import { groupByDay, type DayGroup } from "@/lib/home";
import type { Transaction } from "@/lib/types";

const PAGE_SIZE = 50;

/** The fee of a transfer goes away with that transfer, on the Accounts page. */
const canChange = (t: Transaction) => !t.transferId;

/** Whole days until there are enough entries, so a day's total is never cut. */
function firstDays(groups: DayGroup[], wanted: number): DayGroup[] {
  let shown = 0;
  return groups.filter((g) => {
    if (shown >= wanted) return false;
    shown += g.entries.length;
    return true;
  });
}

export default function TransactionsView() {
  const { transactions, loading, failed, retry, add, edit, remove } =
    useTransactions();
  const { accounts } = useAccounts();
  const { count } = useEntry();
  const today = useToday();
  const [view, setView] = useState({ filters: NO_FILTERS, wanted: PAGE_SIZE, count });
  const [form, setForm] = useState<{ editing: Transaction | null } | null>(null);
  const [deleting, setDeleting] = useState<string[] | null>(null);

  // A new entry must not stay hidden behind an old search.
  const { filters, wanted } =
    view.count === count ? view : { filters: NO_FILTERS, wanted: PAGE_SIZE };
  const setFilters = (next: typeof filters) =>
    setView({ filters: next, wanted: PAGE_SIZE, count });

  const groups = groupByDay(applyFilters(transactions, filters), accounts, filters.search);
  const visible = firstDays(groups, wanted);
  const select = useBulkSelect(
    visible.flatMap((g) => g.entries.filter(canChange).map((t) => t.id)),
  );

  if (failed) {
    return <ErrorFallback title="Couldn't load your transactions" onRetry={retry} />;
  }
  if (loading) return <PageSkeleton />;

  const names = new Map(accounts.map((a) => [a.id, a.name]));

  return (
    <div lang="fil" className={s.list}>
      <div className={s.listTop}>
        <h1 className={s.listTitle}>{copy.list.title}</h1>
        <div className="flex flex-wrap gap-2">
          {visible.length > 0 && !select.selecting && (
            <Button variant="secondary" onClick={select.start}>
              {copy.list.select}
            </Button>
          )}
          <Button variant="secondary" onClick={() => setForm({ editing: null })}>
            {copy.list.add}
          </Button>
        </div>
      </div>

      {transactions.length > 0 && (
        <TransactionFilters
          filters={filters}
          categories={[...new Set(transactions.map((t) => t.category))].sort()}
          accounts={accounts}
          onChange={(next) => {
            select.clear();
            setFilters(next);
          }}
        />
      )}

      {visible.length === 0 && (
        <div className={s.card}>
          <p>{transactions.length === 0 ? copy.list.empty : copy.list.none}</p>
          {transactions.length > 0 && (
            <button type="button" className={s.link} onClick={() => setFilters(NO_FILTERS)}>
              {copy.list.clear}
            </button>
          )}
        </div>
      )}
      {visible.map((g) => (
        <section key={g.date} className={s.card}>
          <div className={s.cardTop}>
            <h2 className={s.h2}>{copy.day(g.date, today, addDays(today, -1))}</h2>
            <p className={s.daySpent}>{copy.list.spent(g.spent)}</p>
          </div>
          <ul className={s.entries}>
            {g.entries.map((t) => (
              <EntryRow
                key={t.id}
                entry={t}
                account={names.get(t.accountId ?? "")}
                {...(canChange(t) && select.itemProps(t.id))}
                data-selected={select.isSelected(t.id) || undefined}
                className={select.selecting ? "cursor-pointer select-none" : undefined}
                before={
                  select.selecting && canChange(t) && (
                    <SelectCircle
                      checked={select.isSelected(t.id)}
                      onToggle={() => select.toggleOne(t.id)}
                      label={`Select ${t.title}`}
                    />
                  )
                }
                after={
                  !select.selecting && canChange(t) && (
                    <ActionMenu
                      label={t.title}
                      onEdit={() => setForm({ editing: t })}
                      onDelete={() => setDeleting([t.id])}
                    />
                  )
                }
              />
            ))}
          </ul>
        </section>
      ))}
      {visible.length < groups.length && (
        <Button
          variant="secondary"
          className="justify-self-center"
          onClick={() => setView({ filters, wanted: wanted + PAGE_SIZE, count })}
        >
          {copy.list.more}
        </Button>
      )}

      {select.selecting && (
        <SelectionBar
          count={select.selected.length}
          allSelected={select.allSelected}
          onToggleAll={select.toggleAll}
          onCancel={select.exit}
          onDelete={() => setDeleting(select.selected)}
        />
      )}

      {form && (
        <TransactionModal
          editing={form.editing}
          accounts={accounts}
          onClose={() => setForm(null)}
          onSave={(data, attempt) =>
            form.editing ? edit(form.editing.id, data) : add(data, attempt)
          }
        />
      )}

      {deleting && (
        <ConfirmDialog
          title={
            deleting.length === 1
              ? "Delete transaction?"
              : `Delete ${deleting.length} transactions?`
          }
          description={
            deleting.length === 1
              ? `"${transactions.find((t) => t.id === deleting[0])?.title ?? "This"}" will be gone for good.`
              : "They will be gone for good."
          }
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            await remove(deleting);
            select.exit();
          }}
        />
      )}
    </div>
  );
}
