"use client";

import {
  AccountField,
  AmountField,
  ChoiceField,
  DateField,
  TextField,
} from "@/components/ui/fields";
import FormModal from "@/components/ui/FormModal";
import { useForm, type Attempt } from "@/hooks/useForm";
import { useCopy } from "@/hooks/useCopy";
import { todayISO } from "@/lib/dates";
import { LIMITS, loanSchema } from "@/lib/schemas";
import type { Account, Loan } from "@/lib/types";

/** The money part can't change once it moved a balance: only name, date and note. */
export default function LoanModal({
  editing,
  accounts,
  onClose,
  onSave,
}: {
  editing: Loan | null;
  accounts: Account[];
  onClose: () => void;
  onSave: (loan: Omit<Loan, "id">, attempt: Attempt) => Promise<void>;
}) {
  const copy = useCopy();
  const t = copy.utang;
  const { values, errors, busy, update, handleSubmit } = useForm({
    schema: loanSchema,
    initial: {
      person: editing?.person ?? "",
      direction: editing?.direction ?? ("owed_to_me" as Loan["direction"]),
      amount: editing ? String(editing.amount) : "",
      date: editing?.date ?? todayISO(),
      dueDate: editing?.dueDate ?? "",
      note: editing?.note ?? "",
      accountId: editing?.accountId ?? "",
    },
    prepare: (v) => ({ ...v, accountId: v.accountId || null }),
    onSubmit: async (loan, attempt) => {
      await onSave(loan, attempt);
      onClose();
    },
  });

  return (
    <FormModal
      title={editing ? t.edit : t.add}
      description={t.intro}
      submitLabel={copy.bills.save}
      editing={Boolean(editing)}
      busy={busy}
      error={errors.form}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      {!editing && (
        <ChoiceField
          name="direction"
          label={t.which}
          options={t.ways}
          value={values.direction}
          onValue={(direction) => update({ direction })}
        />
      )}
      <TextField
        name="person"
        label={t.who}
        data-autofocus
        autoComplete="off"
        value={values.person}
        error={errors.person}
        maxLength={LIMITS.name}
        onValue={(person) => update({ person })}
      />
      {!editing && (
        <>
          <AmountField
            name="amount"
            label={t.amount}
            value={values.amount}
            error={errors.amount}
            onValue={(amount) => update({ amount })}
          />
          <AccountField
            name="accountId"
            label={values.direction === "i_owe" ? t.into : t.from}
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
        </>
      )}
      <DateField
        name="dueDate"
        label={t.due}
        value={values.dueDate}
        error={errors.dueDate}
        onValue={(dueDate) => update({ dueDate })}
      />
      <TextField
        name="note"
        label={t.note}
        value={values.note}
        error={errors.note}
        maxLength={LIMITS.note}
        onValue={(note) => update({ note })}
      />
    </FormModal>
  );
}
