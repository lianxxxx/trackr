"use client";

import { useState } from "react";
import { TbPlus } from "react-icons/tb";
import TransferList from "@/components/accounts/TransferList";
import TransferModal from "@/components/accounts/TransferModal";
import AccountModal from "@/components/modals/AccountModal";
import AccountsSkeleton from "@/components/skeletons/AccountsSkeleton";
import ActionMenu from "@/components/ui/ActionMenu";
import Button from "@/components/ui/Button";
import { accountIcons } from "@/components/ui/categoryIcons";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import ErrorFallback from "@/components/ui/ErrorFallback";
import IconTile from "@/components/ui/IconTile";
import PageHeader from "@/components/ui/PageHeader";
import SelectCircle from "@/components/ui/SelectCircle";
import SelectionBar from "@/components/ui/SelectionBar";
import { useAccounts } from "@/hooks/useAccounts";
import { useBulkSelect } from "@/hooks/useBulkSelect";
import { ACCOUNT_TYPES } from "@/lib/categories";
import { copy } from "@/lib/copy";
import { formatPeso, sumPesos } from "@/lib/money";
import { card, focusRing, muted } from "@/lib/styles";
import type { Account, AccountType } from "@/lib/types";

const TYPES = Object.keys(ACCOUNT_TYPES) as AccountType[];

export default function AccountsView() {
  const { accounts, loading, failed, retry, add, edit, remove } = useAccounts();
  const [filter, setFilter] = useState<AccountType | null>(null);
  const [form, setForm] = useState<{ editing: Account | null } | null>(null);
  const [moving, setMoving] = useState(false);
  const [deleting, setDeleting] = useState<string[] | null>(null);

  const visible = filter ? accounts.filter((a) => a.type === filter) : accounts;
  const select = useBulkSelect(visible.map((a) => a.id));

  if (failed) {
    return <ErrorFallback title="Couldn't load your accounts" onRetry={retry} />;
  }
  if (loading) return <AccountsSkeleton />;

  return (
    <div>
      <PageHeader title="Accounts" description="Every wallet in one place.">
        {visible.length > 0 && !select.selecting && (
          <Button variant="secondary" onClick={select.start}>
            Select
          </Button>
        )}
        {accounts.length > 1 && !select.selecting && (
          <Button variant="secondary" onClick={() => setMoving(true)}>
            {copy.lipat.title}
          </Button>
        )}
        <Button onClick={() => setForm({ editing: null })}>
          <TbPlus size={18} aria-hidden />
          <span>
            Add <span className="hidden sm:inline">account</span>
          </span>
        </Button>
      </PageHeader>

      <div className="mb-7 rounded-3xl bg-brand p-6 text-white shadow-key">
        <h2 className="text-sm mb-1">Total balance</h2>
        <p className="text-4xl font-semibold tracking-tight wrap-anywhere">
          {formatPeso(sumPesos(accounts.map((a) => a.balance)))}
        </p>
        <p className="text-sm mt-2">
          {accounts.length} {accounts.length === 1 ? "account" : "accounts"}
        </p>
      </div>

      {accounts.length > 0 && (
        <div
          role="group"
          aria-label="Filter by type"
          className="flex flex-wrap items-center gap-2 mb-4"
        >
          {[null, ...TYPES].map((type) => (
            <button
              key={type ?? "all"}
              type="button"
              aria-pressed={filter === type}
              onClick={() => {
                select.clear();
                setFilter(type);
              }}
              className={`text-sm font-medium px-3.5 py-1.5 rounded-full border cursor-pointer transition-colors ${focusRing} ${
                filter === type
                  ? "bg-blue-500 border-blue-500 text-white"
                  : "bg-face text-soft border-rule hover:bg-well"
              }`}
            >
              {type ? ACCOUNT_TYPES[type].short : "All"}
            </button>
          ))}
        </div>
      )}

      {visible.length === 0 ? (
        <div className={card}>
          <EmptyState
            title={
              filter
                ? `No ${ACCOUNT_TYPES[filter].short} accounts yet`
                : "No accounts yet"
            }
            description="Add one to keep its balance here."
          />
        </div>
      ) : (
        <ul className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {visible.map((account) => (
            <li
              key={account.id}
              {...select.itemProps(account.id)}
              className={`rounded-2xl p-5 border flex flex-wrap items-center gap-3 select-none transition-colors ${
                select.selecting ? "cursor-pointer" : ""
              } ${
                select.isSelected(account.id)
                  ? "bg-blue-50/60 dark:bg-blue-500/5 border-blue-200 dark:border-blue-500/30"
                  : "bg-face border-rule"
              }`}
            >
              {select.selecting && (
                <SelectCircle
                  checked={select.isSelected(account.id)}
                  onToggle={() => select.toggleOne(account.id)}
                  label={`Select ${account.name}`}
                />
              )}
              <IconTile size="lg">{accountIcons[account.type]}</IconTile>
              <div className="min-w-0 flex-[1_1_8rem]">
                <p className="font-semibold wrap-anywhere">{account.name}</p>
                <p className={`text-xs ${muted}`}>
                  {ACCOUNT_TYPES[account.type]?.label}
                </p>
              </div>
              <p
                className={`ml-auto text-base font-semibold tabular-nums whitespace-nowrap ${
                  account.balance < 0 ? "text-bad" : ""
                }`}
              >
                {formatPeso(account.balance)}
              </p>
              {!select.selecting && (
                <ActionMenu
                  label={account.name}
                  onEdit={() => setForm({ editing: account })}
                  onDelete={() => setDeleting([account.id])}
                />
              )}
            </li>
          ))}
        </ul>
      )}

      <TransferList accounts={accounts} />

      {moving && <TransferModal onClose={() => setMoving(false)} />}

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
        <AccountModal
          editing={form.editing}
          onClose={() => setForm(null)}
          onSave={({ balance, ...details }) => {
            if (!form.editing) return add({ balance, ...details });
            // Send the balance only if it was changed here. Otherwise a rename
            // could undo a transaction added on another device meanwhile.
            return edit(
              form.editing.id,
              balance === form.editing.balance
                ? details
                : { balance, ...details },
            );
          }}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title={
            deleting.length === 1
              ? "Delete account?"
              : `Delete ${deleting.length} accounts?`
          }
          description={`${
            deleting.length === 1
              ? `"${accounts.find((a) => a.id === deleting[0])?.name ?? "This account"}" will be gone for good.`
              : "They will be gone for good."
          } Linked transactions stay in your list.`}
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
