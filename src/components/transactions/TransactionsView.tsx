"use client";

import { useState } from "react";
import { TbChevronLeft, TbChevronRight, TbPlus } from "react-icons/tb";
import TransactionModal from "@/components/modals/TransactionModal";
import TransactionsSkeleton from "@/components/skeletons/TransactionsSkeleton";
import TransactionAmount from "@/components/transactions/TransactionAmount";
import TransactionFilters, {
  applyFilters,
  NO_FILTERS,
} from "@/components/transactions/TransactionFilters";
import ActionMenu from "@/components/ui/ActionMenu";
import Button from "@/components/ui/Button";
import { transactionIcon } from "@/components/ui/categoryIcons";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import ErrorFallback from "@/components/ui/ErrorFallback";
import IconTile from "@/components/ui/IconTile";
import PageHeader from "@/components/ui/PageHeader";
import SelectCircle from "@/components/ui/SelectCircle";
import SelectionBar from "@/components/ui/SelectionBar";
import { useAccounts } from "@/hooks/useAccounts";
import { useBulkSelect } from "@/hooks/useBulkSelect";
import { useTransactions } from "@/hooks/useTransactions";
import { formatDate } from "@/lib/dates";
import { card, focusRing, muted } from "@/lib/styles";
import type { Transaction } from "@/lib/types";

const PAGE_SIZE = 10;

export default function TransactionsView() {
  const { transactions, loading, failed, retry, add, edit, remove } =
    useTransactions();
  const { accounts } = useAccounts();
  const [filters, setFilters] = useState(NO_FILTERS);
  const [wantedPage, setWantedPage] = useState(1);
  const [form, setForm] = useState<{ editing: Transaction | null } | null>(
    null,
  );
  const [deleting, setDeleting] = useState<string[] | null>(null);

  const filtered = applyFilters(transactions, filters);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  // After deleting the last item on the last page, this steps back by itself.
  const page = Math.min(wantedPage, totalPages);
  const first = (page - 1) * PAGE_SIZE;
  const visible = filtered.slice(first, first + PAGE_SIZE);
  const select = useBulkSelect(visible.map((t) => t.id));

  if (failed) {
    return (
      <ErrorFallback title="Couldn't load your transactions" onRetry={retry} />
    );
  }
  if (loading) return <TransactionsSkeleton />;

  const categories = [...new Set(transactions.map((t) => t.category))].sort();
  const accountName = (id?: string | null) =>
    accounts.find((a) => a.id === id)?.name;
  const goToPage = (next: number) => {
    select.clear();
    setWantedPage(next);
  };
  const pageButton = `p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors ${muted} ${focusRing}`;

  return (
    <div>
      <PageHeader title="Transactions" description="Every peso in and out.">
        {visible.length > 0 && !select.selecting && (
          <Button variant="secondary" onClick={select.start}>
            Select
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
          categories={categories}
          accounts={accounts}
          onChange={(next) => {
            goToPage(1);
            setFilters(next);
          }}
        />
      )}

      <div className={card}>
        {visible.length === 0 ? (
          transactions.length === 0 ? (
            <EmptyState
              title="No transactions yet"
              description="Add your first income or expense to get started."
            />
          ) : (
            <EmptyState
              title="Nothing matches"
              description="Try a different search or filter."
            >
              <Button
                variant="secondary"
                onClick={() => setFilters(NO_FILTERS)}
              >
                Clear filters
              </Button>
            </EmptyState>
          )
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {visible.map((t) => (
              <li
                key={t.id}
                {...select.itemProps(t.id)}
                className={`flex items-center gap-3 px-4 sm:px-6 py-3.5 transition-colors select-none first:rounded-t-2xl last:rounded-b-2xl ${
                  select.selecting ? "cursor-pointer" : ""
                } ${
                  select.isSelected(t.id)
                    ? "bg-blue-50/60 dark:bg-blue-500/5"
                    : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                }`}
              >
                {select.selecting && (
                  <SelectCircle
                    checked={select.isSelected(t.id)}
                    onToggle={() => select.toggleOne(t.id)}
                    label={`Select ${t.title}`}
                  />
                )}
                <IconTile size="sm">{transactionIcon(t.category)}</IconTile>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{t.title}</p>
                  <p className={`text-xs truncate ${muted}`}>
                    {[t.category, formatDate(t.date), accountName(t.accountId)]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {t.note && (
                    <p
                      title={t.note}
                      className={`hidden sm:block text-xs truncate ${muted}`}
                    >
                      {t.note}
                    </p>
                  )}
                </div>
                <TransactionAmount transaction={t} />
                {!select.selecting && (
                  <ActionMenu
                    label={t.title}
                    onEdit={() => setForm({ editing: t })}
                    onDelete={() => setDeleting([t.id])}
                  />
                )}
              </li>
            ))}
          </ul>
        )}

        {totalPages > 1 && (
          <nav
            aria-label="Pages"
            className="flex items-center justify-between px-4 sm:px-6 py-2.5 border-t border-slate-100 dark:border-slate-800"
          >
            <p className={`text-xs tabular-nums ${muted}`}>
              {first + 1} to {first + visible.length} of {filtered.length}
            </p>
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                aria-label="Previous page"
                onClick={() => goToPage(page - 1)}
                disabled={page === 1}
                className={pageButton}
              >
                <TbChevronLeft size={16} />
              </button>
              <span
                className={`min-w-14 text-center text-xs tabular-nums ${muted}`}
              >
                {page} / {totalPages}
              </span>
              <button
                type="button"
                aria-label="Next page"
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
