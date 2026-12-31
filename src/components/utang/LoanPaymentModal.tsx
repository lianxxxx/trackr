"use client";

import { TbCash } from "react-icons/tb";
import { AccountField, AmountField, DateField } from "@/components/ui/fields";
import FormModal from "@/components/ui/FormModal";
import { useForm, type Attempt } from "@/hooks/useForm";
import { useCopy } from "@/hooks/useCopy";
import { todayISO } from "@/lib/dates";
import type { OpenLoan } from "@/lib/loans";
import { loanPaymentSchema } from "@/lib/schemas";
import type { Account, LoanPayment } from "@/lib/types";

export default function LoanPaymentModal({
  loan,
  accounts,
  onClose,
  onSave,
}: {
  loan: OpenLoan;
  accounts: Account[];
  onClose: () => void;
  onSave: (payment: Omit<LoanPayment, "id">, attempt: Attempt) => Promise<void>;
}) {
  const copy = useCopy();
  const t = copy.utang;
  const mine = loan.direction === "i_owe";
  const { values, errors, busy, update, handleSubmit } = useForm({
    schema: loanPaymentSchema(loan.left),
    initial: {
      amount: String(loan.left),
      date: todayISO(),
      accountId: loan.accountId ?? "",
    },
    prepare: (v) => ({ ...v, accountId: v.accountId || null }),
    onSubmit: async (payment, attempt) => {
      await onSave({ ...payment, loanId: loan.id }, attempt);
      onClose();
    },
  });
  return (
    <FormModal
      title={mine ? t.payMine(loan.person) : t.payTitle(loan.person)}
      description={t.payIntro(loan.left)}
      submitLabel={copy.bills.save}
      icon={<TbCash size={20} />}
      busy={busy}
      error={errors.form}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <AmountField
        name="amount"
        label={t.amount}
        data-autofocus
        value={values.amount}
        error={errors.amount}
        onValue={(amount) => update({ amount })}
      />
      <AccountField
        name="accountId"
        label={mine ? t.from : t.into}
        accounts={accounts}
        none={t.noAccount}
        value={values.accountId}
        onValue={(accountId) => update({ accountId })}
      />
      <DateField
        name="date"
        label={t.date}
        value={values.date}
        error={errors.date}
        onValue={(date) => update({ date })}
      />
    </FormModal>
  );
}
