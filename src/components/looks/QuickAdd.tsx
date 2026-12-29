"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useDemo } from "@/components/demo/DemoProvider";
import { copy } from "@/lib/copy";
import { addDays } from "@/lib/dates";
import { formatPeso } from "@/lib/money";
import { parseQuickAdd } from "@/lib/quickAdd";
import type { TransactionType } from "@/lib/types";

const UNDO_MS = 8000;

export type Styles = Record<string, string>;

/** One line in, one entry out. Each look brings its own styles. */
export default function QuickAdd({ styles: s }: { styles: Styles }) {
  const { data, today, add, lastAdded, undo, forgetLast } = useDemo();
  const [text, setText] = useState("");
  // What the user corrected by hand. Kept until this line is saved or cleared.
  const [fixed, setFixed] = useState<{ type?: TransactionType; accountId?: string }>({});
  const [problem, setProblem] = useState("");
  const [said, setSaid] = useState("");
  const [onUndo, setOnUndo] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();

  const parsed = parseQuickAdd(text, {
    accounts: data.accounts,
    history: data.transactions,
    lastAccountId: data.transactions[0]?.accountId ?? null,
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
    // Cleared, or replaced by a different line.
    if (value.trim() === "" || value[0] !== text[0]) setFixed({});
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    input.current?.focus();
    // Also the second tap of a double tap.
    if (text.trim() === "") return;
    if (parsed.amount === null) {
      setProblem(copy.add.noAmount);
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
      : null;

  return (
    <div className={s.add}>
      <p role="status" className="sr-only">
        {said}
      </p>
      {lastAdded && text === "" && (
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
            <select
              className={s.chip}
              aria-label={copy.add.account}
              value={accountId ?? ""}
              onChange={(e) => setFixed((f) => ({ ...f, accountId: e.target.value }))}
            >
              {accountId === null && <option value="">{copy.add.account}</option>}
              {data.accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            <span className={s.fact}>{category}</span>
            <span className={s.fact}>{day}</span>
          </div>
          {hint && (
            <p id={`${id}-hint`} role="status" className={s.hint}>
              {hint}
            </p>
          )}
        </div>
      )}
      {problem && (
        <p id={`${id}-problem`} role="alert" className={s.problem}>
          {problem}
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
    </div>
  );
}
