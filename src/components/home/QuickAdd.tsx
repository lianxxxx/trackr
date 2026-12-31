"use client";

import { useEffect, useId, useRef, useState } from "react";
import TransferModal from "@/components/accounts/TransferModal";
import TransactionModal from "@/components/modals/TransactionModal";
import { useEntry } from "@/context/EntryContext";
import { useAccounts } from "@/hooks/useAccounts";
import { useToday } from "@/hooks/useToday";
import { useTransactions } from "@/hooks/useTransactions";
import { isSpending, usualAccount } from "@/lib/balances";
import { useCopy } from "@/hooks/useCopy";
import { words } from "@/lib/copy";
import { addDays } from "@/lib/dates";
import { formatPeso } from "@/lib/money";
import { parseQuickAdd } from "@/lib/quickAdd";
import type { Account, TransactionType } from "@/lib/types";
import s from "./money.module.css";

const UNDO_MS = 8000;

/** Says it when the big number will not move. */
export const accountHint = (account: Account | undefined): string | null =>
  !account
    ? words().add.noAccount
    : isSpending(account)
      ? null
      : words().add.notCounted(account.name);

/** One line in, one entry out. */
export default function QuickAdd() {
  const copy = useCopy();
  const { add, lastAdded, undo, forgetLast, failed, retry, forgetFailed } = useEntry();
  const today = useToday();
  const { accounts, loading, failed: noAccounts } = useAccounts();
  const { transactions, add: addFull } = useTransactions();
  const [full, setFull] = useState(false);
  const [moving, setMoving] = useState(false);
  const [text, setText] = useState("");
  // What the user corrected by hand. Kept until this line is saved or cleared.
  const [fixed, setFixed] = useState<{ type?: TransactionType; accountId?: string }>({});
  const [problem, setProblem] = useState<"" | "noAmount" | "wait" | "noAccounts">("");
  const [said, setSaid] = useState("");
  const [onUndo, setOnUndo] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();

  const parsed = parseQuickAdd(text, {
    accounts,
    history: transactions,
    lastAccountId: usualAccount(accounts, transactions),
    today,
  });
  const type = fixed.type ?? parsed.type;
  // A category for spending makes no sense on income, and the other way around.
  const category = type === parsed.type ? parsed.category : "Other";
  const accountId = fixed.accountId ?? parsed.accountId;
  const title = parsed.title || copy.add.noTitle[type];
  const day = copy.day(parsed.date, today, addDays(today, -1));

  useEffect(() => {
    // Undo must not vanish from under someone who is on it.
    if (!lastAdded || onUndo) return;
    const timer = setTimeout(forgetLast, UNDO_MS);
    return () => clearTimeout(timer);
  }, [lastAdded, forgetLast, onUndo]);

  const change = (value: string) => {
    setText(value);
    setProblem("");
    if (value.trim() === "") setFixed({});
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    input.current?.focus();
    // Also the second tap of a double tap.
    if (text.trim() === "") return;
    if (parsed.amount === null) {
      setProblem("noAmount");
      return;
    }
    // Without the accounts it would be saved with none, and move no balance.
    if (loading || noAccounts) {
      setProblem(loading ? "wait" : "noAccounts");
      return;
    }
    add({ title, amount: parsed.amount, type, category, date: parsed.date, note: "", accountId });
    setSaid(copy.add.saved(title, parsed.amount));
    change("");
  };

  const hint = parsed.maybeTransfer
    ? copy.add.transfer
    : parsed.unsureAmount && parsed.amount !== null
      ? copy.add.unsure(parsed.amount)
      : loading || noAccounts
        ? null
        : accountHint(accounts.find((a) => a.id === accountId));

  return (
    <div>
      <p role="status" className="sr-only">
        {said}
      </p>
      {failed && text === "" && (
        <div className={s.saved}>
          <span>{copy.add.failed(failed.title, failed.amount)}</span>
          <span className="flex shrink-0">
            <button type="button" className={s.undo} onClick={forgetFailed}>
              {copy.add.drop}
            </button>
            <button
              type="button"
              className={s.undo}
              onClick={() => {
                retry();
                input.current?.focus();
              }}
            >
              {copy.add.retry}
            </button>
          </span>
        </div>
      )}
      {lastAdded && !failed && text === "" && (
        <div className={s.saved}>
          <span>{copy.add.saved(lastAdded.title, lastAdded.amount)}</span>
          <button
            type="button"
            className={s.undo}
            onFocus={() => setOnUndo(true)}
            onBlur={() => setOnUndo(false)}
            onClick={() => {
              undo();
              setOnUndo(false);
              setSaid(copy.add.undone);
              input.current?.focus();
            }}
          >
            {copy.add.undo}
          </button>
        </div>
      )}
      {text.trim() !== "" && (
        <div className={s.preview}>
          <p className={s.previewMain}>
            <strong>{parsed.amount === null ? "₱?" : formatPeso(parsed.amount)}</strong>{" "}
            <span>{title}</span>
          </p>
          <div className={s.previewRow}>
            <button
              type="button"
              className={s.chip}
              data-type={type}
              aria-label={copy.add.flip(copy.add[type])}
              onClick={() =>
                setFixed((f) => ({ ...f, type: type === "income" ? "expense" : "income" }))
              }
            >
              {copy.add[type]} <span aria-hidden>⇄</span>
            </button>
            {accounts.length > 0 && <select
              className={s.chip}
              aria-label={copy.add.account}
              value={accountId ?? ""}
              onChange={(e) => setFixed((f) => ({ ...f, accountId: e.target.value }))}
            >
              {accountId === null && <option value="">{copy.add.account}</option>}
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>}
            <span className={s.fact}>{category}</span>
            <span className={s.fact}>{day}</span>
            <button type="button" className={s.more} onClick={() => setFull(true)}>
              {copy.add.full}
            </button>
          </div>
          {hint && (
            <p id={`${id}-hint`} role="status" className={s.hint}>
              {hint}
            </p>
          )}
          {parsed.maybeTransfer && accounts.length > 1 && (
            <button type="button" className={s.more} onClick={() => setMoving(true)}>
              {copy.lipat.title}
            </button>
          )}
        </div>
      )}
      {problem && (
        <p id={`${id}-problem`} role="alert" className={s.problem}>
          {copy.add[problem]}
        </p>
      )}
      <form onSubmit={submit} className={s.form}>
        <label htmlFor={id} className="sr-only">
          {copy.add.label}
        </label>
        <input
          ref={input}
          id={id}
          name="quick-add"
          className={s.input}
          value={text}
          onChange={(e) => {
            change(e.target.value);
            setSaid("");
          }}
          placeholder={copy.add.placeholder}
          aria-invalid={problem !== ""}
          aria-describedby={problem ? `${id}-problem` : hint ? `${id}-hint` : undefined}
          autoComplete="off"
          autoCapitalize="none"
          enterKeyHint="done"
          maxLength={200}
        />
        <button type="submit" className={s.save}>
          {copy.add.save}
        </button>
      </form>
      {moving && (
        <TransferModal
          initial={{ amount: parsed.amount ?? undefined, date: parsed.date }}
          onClose={() => setMoving(false)}
          onSaved={() => change("")}
        />
      )}
      {full && (
        <TransactionModal
          editing={null}
          initial={{ title: parsed.title, amount: parsed.amount ?? undefined, type, category, date: parsed.date, accountId }}
          accounts={accounts}
          onClose={() => setFull(false)}
          onSave={async (entry) => {
            await addFull(entry);
            change("");
          }}
        />
      )}
    </div>
  );
}
