"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { TbCheck } from "react-icons/tb";
import { AccountField, AmountField, DateField } from "@/components/ui/fields";
import FormModal from "@/components/ui/FormModal";
import { useStore } from "@/context/StoreContext";
import { useToast } from "@/context/ToastContext";
import { useForm } from "@/hooks/useForm";
import { useTransactions } from "@/hooks/useTransactions";
import { usualAccount } from "@/lib/balances";
import { copy } from "@/lib/copy";
import { todayISO } from "@/lib/dates";
import { newId } from "@/lib/id";
import type { Bill } from "@/lib/schedule";
import { payBillSchema } from "@/lib/schemas";
import type { Account } from "@/lib/types";

const t = copy.bills;

/** "Bayad na": records the expense and moves the bill to its next date. */
export default function PayBillModal({
  bill,
  accounts,
  onClose,
}: {
  bill: Bill;
  accounts: Account[];
  onClose: () => void;
}) {
  const { store } = useStore();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const { transactions } = useTransactions();
  // One id for this form, so trying again after a lost connection is safe.
  const [id] = useState(newId);

  const { values, errors, busy, update, handleSubmit } = useForm({
    schema: payBillSchema,
    initial: {
      amount: String(bill.amount),
      date: todayISO(),
      accountId: bill.accountId ?? usualAccount(accounts, transactions) ?? "",
    },
    prepare: (v) => ({ ...v, accountId: v.accountId || null }),
    onSubmit: async (payment) => {
      const paid = await store
        .payBill({ id, billId: bill.id, due: bill.dueDate, ...payment })
        .catch((error) => {
          // Paid before for this same date.
          if (error?.code === "23505") return false;
          throw error;
        });
      onClose();
      await queryClient.invalidateQueries();
      showToast("success", paid ? t.done(bill.title) : t.already(bill.title));
    },
  });

  return (
    <FormModal
      title={t.payTitle(bill.title)}
      description={t.payIntro}
      submitLabel={t.paid}
      icon={<TbCheck size={20} />}
      busy={busy}
      error={errors.form}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <AmountField
        name="amount"
        label={t.amount}
        value={values.amount}
        error={errors.amount}
        onValue={(amount) => update({ amount })}
      />
      <AccountField
        name="accountId"
        label={t.from}
        accounts={accounts}
        none={t.noAccount}
        value={values.accountId}
        onValue={(accountId) => update({ accountId })}
      />
      <DateField
        name="date"
        label={t.payDate}
        value={values.date}
        error={errors.date}
        onValue={(date) => update({ date })}
      />
    </FormModal>
  );
}
