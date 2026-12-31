"use client";

import { useId, useState } from "react";
import GoalModal from "@/components/modals/GoalModal";
import Button from "@/components/ui/Button";
import { useEntry } from "@/context/EntryContext";
import { useGoals } from "@/hooks/useGoals";
import { accountHint } from "@/components/home/QuickAdd";
import { usualAccount } from "@/lib/balances";
import { useCopy } from "@/hooks/useCopy";
import { kayaBa } from "@/lib/kayaBa";
import type { PwedePa } from "@/lib/pwedePa";
import { parseQuickAdd } from "@/lib/quickAdd";
import type { Account, Transaction } from "@/lib/types";
import s from "./money.module.css";

/** Type a price, see what it does to the days until payday. */
export default function KayaBa({
  pwede,
  accounts,
  transactions,
  today,
  until,
}: {
  pwede: PwedePa;
  accounts: Account[];
  transactions: Transaction[];
  today: string;
  until: string | null;
}) {
  const t = useCopy().kaya;
  const id = useId();
  const [text, setText] = useState("");
  const [making, setMaking] = useState(false);
  const { add } = useEntry();
  const goals = useGoals();

  const parsed = parseQuickAdd(text, {
    accounts,
    history: transactions,
    lastAccountId: usualAccount(accounts, transactions),
    today,
  });
  const answer = parsed.amount === null ? null : kayaBa(parsed.amount, pwede);
  const account = accounts.find((a) => a.id === parsed.accountId);
  const title = parsed.title || t.thing;

  return (
    <section className={s.card}>
      <h2 className={s.h2}>{t.title}</h2>
      <label htmlFor={id} className="mt-1 mb-2 block text-soft">
        {t.label}
      </label>
      <input
        id={id}
        className={s.input}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t.placeholder}
        autoComplete="off"
        autoCapitalize="none"
        maxLength={200}
        aria-describedby={`${id}-answer`}
      />
      <p id={`${id}-answer`} role="status" className={s.answer} data-answer={answer?.answer}>
        {answer && t.answer(answer, until)}
      </p>
      {answer && (
        <p className="mt-1 text-soft">
          {accountHint(account) ?? t.from(account!.name)}
        </p>
      )}
      {answer && parsed.amount !== null && (
        <div className="mt-3 flex flex-wrap gap-2 pb-1">
          <Button variant="secondary" onClick={() => setMaking(true)}>
            {t.goal}
          </Button>
          <Button
            onClick={() => {
              add({
                title,
                amount: parsed.amount!,
                type: "expense",
                // A guess for income makes no sense on something to buy.
                category: parsed.type === "expense" ? parsed.category : "Other",
                date: today,
                note: "",
                accountId: parsed.accountId,
              });
              setText("");
            }}
          >
            {t.buy}
          </Button>
        </div>
      )}
      {making && (
        <GoalModal
          editing={null}
          initial={{ title, targetAmount: parsed.amount ?? undefined, deadline: pwede.end }}
          onClose={() => setMaking(false)}
          onSave={async (goal, attempt) => {
            await goals.add(goal, attempt);
            setText("");
          }}
        />
      )}
    </section>
  );
}
