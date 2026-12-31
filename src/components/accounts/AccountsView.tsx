"use client";

import { useState } from "react";
import { TbPlus } from "react-icons/tb";
import TransferList from "@/components/accounts/TransferList";
import TransferModal from "@/components/accounts/TransferModal";
import AccountModal from "@/components/modals/AccountModal";
import ActionMenu from "@/components/ui/ActionMenu";
import Button from "@/components/ui/Button";
import { accountIcons } from "@/components/ui/categoryIcons";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import ErrorFallback from "@/components/ui/ErrorFallback";
import IconTile from "@/components/ui/IconTile";
import PageHeader from "@/components/ui/PageHeader";
import PageSkeleton from "@/components/ui/PageSkeleton";
import SelectCircle from "@/components/ui/SelectCircle";
import SelectionBar from "@/components/ui/SelectionBar";
import { useAccounts } from "@/hooks/useAccounts";
import { useBulkSelect } from "@/hooks/useBulkSelect";
import { ACCOUNT_TYPES } from "@/lib/categories";
import { useCopy } from "@/hooks/useCopy";
import { formatPeso, sumPesos } from "@/lib/money";
import { card, focusRing, muted } from "@/lib/styles";
import type { Account, AccountType } from "@/lib/types";


export default function AccountsView() {
  const copy = useCopy();
  const t = copy.accounts;
  const { accounts, loading, failed, retry, add, edit, remove } = useAccounts();
  const [filter, setFilter] = useState<AccountType | null>(null);
  const [form, setForm] = useState<{ editing: Account | null } | null>(null);
  const [moving, setMoving] = useState(false);
  const [deleting, setDeleting] = useState<string[] | null>(null);

  const visible = filter ? accounts.filter((a) => a.type === filter) : accounts;
  const select = useBulkSelect(visible.map((a) => a.id));

  if (failed) {
    return <ErrorFallback title={t.failed} onRetry={retry} />;
  }
  if (loading) return <PageSkeleton />;

  return (
    <div>
      <PageHeader title={t.title} description={t.intro}>
        {visible.length > 0 && !select.selecting && (
          <Button variant="secondary" onClick={select.start}>
            {copy.ui.select}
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
            {t.addShort} <span className="hidden sm:inline">{t.addRest}</span>
          </span>
        </Button>
      </PageHeader>

      <div className="mb-6 rounded-2xl bg-brand p-6 text-white">
        <h2 className="text-sm mb-1">{copy.home.balance}</h2>
        <p className="text-[min(2.5rem,11vw)] leading-tight font-semibold tracking-tight tabular-nums wrap-anywhere">
          {formatPeso(sumPesos(accounts.map((a) => a.balance)))}
        </p>
        <p className="text-sm mt-2">
          {t.count(accounts.length)}
        </p>
      </div>

      {accounts.length > 0 && (
        <div
          role="group"
          aria-label={t.filter}
          className="flex flex-wrap items-center gap-x-2 gap-y-3 mb-5"
        >
          {[null, ...ACCOUNT_TYPES].map((type) => (
            <button
              key={type ?? "all"}
              type="button"
              aria-pressed={filter === type}
              onClick={() => {
                select.clear();
                setFilter(type);
              }}
              className={`text-sm font-medium min-h-9 px-3.5 rounded-full border cursor-pointer transition-colors ${focusRing} ${
                filter === type
                  ? "border-brand bg-brand text-white"
                  : "border-rule bg-face text-soft hover:bg-well"
              }`}
            >
              {type ? t.shortTypes[type] : t.all}
            </button>
          ))}
        </div>
      )}

      {visible.length === 0 ? (
        <div className={card}>
          <EmptyState
            title={t.none(filter ? t.shortTypes[filter] : undefined)}
            description={t.noneHint}
          />
        </div>
      ) : (
        <ul className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {visible.map((account) => (
            <li
              key={account.id}
              {...select.itemProps(account.id)}
              className={`${card} p-5 flex flex-wrap items-center gap-3 select-none ${
                select.selecting ? "cursor-pointer" : ""
              } ${select.isSelected(account.id) ? "border-link! bg-tint" : ""}`}
            >
              {select.selecting && (
                <SelectCircle
                  checked={select.isSelected(account.id)}
                  onToggle={() => select.toggleOne(account.id)}
                  label={copy.ui.selectOne(account.name)}
                />
              )}
              <IconTile size="lg">{accountIcons[account.type]}</IconTile>
              <div className="min-w-0 flex-[1_1_8rem]">
                <p className="font-semibold wrap-anywhere">{account.name}</p>
                <p className={`text-sm ${muted}`}>
                  {t.types[account.type]}
                </p>
              </div>
              <p
                className={`ml-auto font-semibold tabular-nums whitespace-nowrap ${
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
          onSave={({ balance, ...details }, attempt) => {
            if (!form.editing) return add({ balance, ...details }, attempt);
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
          title={t.delete(deleting.length)}
          description={`${
            deleting.length === 1
              ? copy.ui.gone(accounts.find((a) => a.id === deleting[0])?.name ?? copy.ui.this)
              : copy.ui.goneAll
          } ${t.keeps}`}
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
