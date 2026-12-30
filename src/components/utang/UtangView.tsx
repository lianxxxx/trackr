"use client";

import { useState } from "react";
import { TbTrash, TbPlus } from "react-icons/tb";
import s from "@/components/home/money.module.css";
import ActionMenu from "@/components/ui/ActionMenu";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import ErrorFallback from "@/components/ui/ErrorFallback";
import PageHeader from "@/components/ui/PageHeader";
import PageSkeleton from "@/components/ui/PageSkeleton";
import LoanModal from "@/components/utang/LoanModal";
import LoanPaymentModal from "@/components/utang/LoanPaymentModal";
import SingilModal from "@/components/utang/SingilModal";
import { useAccounts } from "@/hooks/useAccounts";
import { useLoans } from "@/hooks/useLoans";
import { useToday } from "@/hooks/useToday";
import { copy } from "@/lib/copy";
import { formatShortDate } from "@/lib/dates";
import { totalLeft, type OpenLoan } from "@/lib/loans";
import { formatPeso } from "@/lib/money";
import { focusRing } from "@/lib/styles";

const t = copy.utang;

type Open =
  | { what: "form"; editing: OpenLoan | null }
  | { what: "pay" | "singil" | "delete"; loan: OpenLoan }
  | { what: "delete-payment"; id: string };

export default function UtangView() {
  const { loans, loading, failed, retry, ...change } = useLoans();
  const { accounts, loading: waiting, failed: noAccounts, retry: again } = useAccounts();
  const today = useToday();
  const [open, setOpen] = useState<Open | null>(null);
  const close = () => setOpen(null);

  if (failed || noAccounts) {
    return (
      <ErrorFallback
        title="Couldn't load your debts"
        onRetry={() => {
          retry();
          again();
        }}
      />
    );
  }
  // The forms pick an account as soon as they open.
  if (loading || waiting) return <PageSkeleton />;

  const settled = loans.filter((l) => l.left <= 0);
  const row = (loan: OpenLoan) => {
    const mine = loan.direction === "i_owe";
    return (
    <li key={loan.id}>
      <div className={s.rowText}>
        <p className={s.rowTitle}>{loan.person}</p>
        <p className={s.rowMeta}>
          {[t.since(loan.date, today), loan.note].filter(Boolean).join(" · ")}
        </p>
        {loan.left > 0 && loan.dueDate && (
          <p className={s.rowMeta} data-late={loan.dueDate < today || undefined}>
            {copy.due(loan.dueDate, today)} · {formatShortDate(loan.dueDate)}
          </p>
        )}
      </div>
      <p className="ml-auto text-right">
        <span className={s.rowAmount}>
          {formatPeso(loan.left > 0 ? loan.left : loan.amount)}
        </span>
        {loan.left > 0 && loan.paid > 0 && (
          <span className={`block ${s.rowMeta}`}>{t.left(loan.amount)}</span>
        )}
      </p>
      <div className={`${s.rowActions} w-full justify-end`}>
        {loan.left > 0 && (
          <>
            {!mine && (
              <Button
                variant="secondary"
                aria-label={`${t.singil}: ${loan.person}`}
                onClick={() => setOpen({ what: "singil", loan })}
              >
                {t.singil}
              </Button>
            )}
            <Button
              variant="secondary"
              aria-label={`${mine ? t.payBack : t.pay}: ${loan.person}`}
              onClick={() => setOpen({ what: "pay", loan })}
            >
              {mine ? t.payBack : t.pay}
            </Button>
          </>
        )}
        <ActionMenu
          label={loan.person}
          onEdit={() => setOpen({ what: "form", editing: loan })}
          onDelete={() => setOpen({ what: "delete", loan })}
        />
      </div>
      {loan.payments.length > 0 && (
        <details className="w-full">
          <summary className={`min-h-6 w-fit cursor-pointer text-soft ${focusRing}`}>
            {t.history} ({loan.payments.length})
          </summary>
          <ul className="mt-1 rounded-xl bg-well px-4 py-1">
            {loan.payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-x-3 py-1.5">
                <span>{formatShortDate(p.date)}</span>
                <span className="ml-auto font-semibold tabular-nums">{formatPeso(p.amount)}</span>
                <button
                  type="button"
                  aria-label={t.removePayment(p.amount)}
                  onClick={() => setOpen({ what: "delete-payment", id: p.id })}
                  className={`cursor-pointer rounded-full p-2 text-soft hover:text-bad ${focusRing}`}
                >
                  <TbTrash size={18} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </li>
    );
  };

  return (
    <div className={s.page}>
      <PageHeader title={t.title} description={t.subtitle}>
        <Button onClick={() => setOpen({ what: "form", editing: null })}>
          <TbPlus size={18} aria-hidden />
          {t.add}
        </Button>
      </PageHeader>
      {loans.length === 0 ? (
        <p className={s.card}>{t.empty}</p>
      ) : (
        <dl className={s.sums}>
          <div className={s.sum}>
            <dt>{t.toMe}</dt>
            <dd>{formatPeso(totalLeft(loans, "owed_to_me"))}</dd>
          </div>
          <div className={s.sum}>
            <dt>{t.iOwe}</dt>
            <dd>{formatPeso(totalLeft(loans, "i_owe"))}</dd>
          </div>
        </dl>
      )}
      <div className={`${s.page} ${s.two}`}>
        {(["owed_to_me", "i_owe"] as const).map((direction) => {
          const list = loans.filter((l) => l.direction === direction && l.left > 0);
          return (
            list.length > 0 && (
              <section key={direction} className={s.card}>
                <h2 className={s.h2}>{direction === "i_owe" ? t.iOwe : t.toMe}</h2>
                <ul className={s.rows}>{list.map(row)}</ul>
              </section>
            )
          );
        })}
      </div>
      {settled.length > 0 && (
        <details className={`${s.card} ${s.fold}`}>
          <summary>
            {t.settled} ({settled.length})
          </summary>
          <ul className={s.rows}>{settled.map(row)}</ul>
        </details>
      )}

      {open?.what === "form" && (
        <LoanModal
          editing={open.editing}
          accounts={accounts}
          onClose={close}
          onSave={(loan, attempt) => {
            if (!open.editing) return change.add(loan, attempt);
            const { person, dueDate, note } = loan;
            return change.edit(open.editing.id, { person, dueDate, note });
          }}
        />
      )}
      {open?.what === "pay" && (
        <LoanPaymentModal
          loan={open.loan}
          accounts={accounts}
          onClose={close}
          onSave={change.pay}
        />
      )}
      {open?.what === "singil" && <SingilModal loan={open.loan} onClose={close} />}
      {open?.what === "delete" && (
        <ConfirmDialog
          title="Delete debt?"
          description={`This removes the debt with ${open.loan.person} and its payments, and puts the account balances back.`}
          onClose={close}
          onConfirm={() => change.remove([open.loan.id])}
        />
      )}
      {open?.what === "delete-payment" && (
        <ConfirmDialog
          title="Delete payment?"
          description="It will count as unpaid again, and the account balance goes back."
          onClose={close}
          onConfirm={() => change.removePayment(open.id)}
        />
      )}
    </div>
  );
}
