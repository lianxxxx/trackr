"use client";

import { useState } from "react";
import { TbChevronLeft, TbChevronRight, TbPlus } from "react-icons/tb";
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
import PageHeader from "@/components/ui/PageHeader";
import PageSkeleton from "@/components/ui/PageSkeleton";
import SelectCircle from "@/components/ui/SelectCircle";
import SelectionBar from "@/components/ui/SelectionBar";
import { useEntry } from "@/context/EntryContext";
import { useAccounts } from "@/hooks/useAccounts";
import { useBulkSelect } from "@/hooks/useBulkSelect";
import { useTransactions } from "@/hooks/useTransactions";
import { copy } from "@/lib/copy";
import { findEntries } from "@/lib/home";
import { card, focusRing } from "@/lib/styles";
import type { Transaction } from "@/lib/types";

const PAGE_SIZE = 10;

/** The fee of a transfer goes away with that transfer, on the Accounts page. */
const canChange = (t: Transaction) => !t.transferId;

export default function TransactionsView() {
  const { transactions, loading, failed, retry, add, edit, remove } =
    useTransactions();
  const { accounts } = useAccounts();
  const { count } = useEntry();
  const [view, setView] = useState({ filters: NO_FILTERS, wantedPage: 1, count });
  const [form, setForm] = useState<{ editing: Transaction | null } | null>(null);
  const [deleting, setDeleting] = useState<string[] | null>(null);

  // A new entry must not stay hidden behind an old search.
  const { filters, wantedPage } =
    view.count === count ? view : { filters: NO_FILTERS, wantedPage: 1 };
  const setFilters = (next: typeof filters) =>
    setView({ filters: next, wantedPage: 1, count });

  const found = findEntries(applyFilters(transactions, filters), accounts, filters.search);
  const totalPages = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  // After deleting the last item on the last page, this steps back by itself.
  const page = Math.min(wantedPage, totalPages);
  const first = (page - 1) * PAGE_SIZE;
  const visible = found.slice(first, first + PAGE_SIZE);
  const select = useBulkSelect(visible.filter(canChange).map((t) => t.id));

  if (failed) {
    return <ErrorFallback title="Couldn't load your transactions" onRetry={retry} />;
  }
  if (loading) return <PageSkeleton />;

  const names = new Map(accounts.map((a) => [a.id, a.name]));

  const goToPage = (next: number) => {
    select.clear();
    setView({ filters, wantedPage: next, count });
  };
  const pageButton = `cursor-pointer rounded-lg p-2 text-soft hover:bg-well disabled:cursor-not-allowed disabled:opacity-30 ${focusRing}`;

  return (
    <div>
      <PageHeader title={copy.list.title} description={copy.list.intro}>
        {visible.length > 0 && !select.selecting && (
          <Button variant="secondary" onClick={select.start}>
            {copy.list.select}
          </Button>
        )}
        <Button onClick={() => setForm({ editing: null })}>
          <TbPlus size={18} aria-hidden />
          <span>
            Add <span className="hidden sm:inline">transaction</span>
          </span>
        </Button>
      </PageHeader>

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

      <div className={`${card} mt-4`}>
        {visible.length === 0 ? (
          <div className="p-6">
            <p>{transactions.length === 0 ? copy.list.empty : copy.list.none}</p>
            {transactions.length > 0 && (
              <button type="button" className={s.link} onClick={() => setFilters(NO_FILTERS)}>
                {copy.list.clear}
              </button>
            )}
          </div>
        ) : (
          <ul className={`${s.entries} ${s.alone}`}>
            {visible.map((t) => (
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
        )}
        {totalPages > 1 && (
          <nav
            aria-label="Pages"
            className="flex flex-wrap items-center justify-between border-t border-rule px-4 py-2.5 text-xs tabular-nums text-soft sm:px-6"
          >
            <p>{copy.list.range(first + 1, first + visible.length, found.length)}</p>
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                aria-label={copy.list.previous}
                onClick={() => goToPage(page - 1)}
                disabled={page === 1}
                className={pageButton}
              >
                <TbChevronLeft size={16} />
              </button>
              <span className="min-w-14 text-center">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                aria-label={copy.list.next}
                onClick={() => goToPage(page + 1)}
                disabled={page === totalPages}
                className={pageButton}
              >
                <TbChevronRight size={16} />
              </button>
            </div>
          </nav>
        )}
      </div>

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
          onSave={(data) =>
            form.editing ? edit(form.editing.id, data) : add(data)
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
