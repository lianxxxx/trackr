"use client";

import {
  AccountField,
  AmountField,
  DateField,
  SelectField,
  TextField,
} from "@/components/ui/fields";
import FormModal from "@/components/ui/FormModal";
import { useForm, type Attempt } from "@/hooks/useForm";
import { useCopy } from "@/hooks/useCopy";
import { todayISO } from "@/lib/dates";
import type { Bill } from "@/lib/schedule";
import { billSchema, LIMITS } from "@/lib/schemas";
import type { Account } from "@/lib/types";

/** The date is left out when it was not touched. */
export type BillChanges = Omit<Bill, "id" | "dueDate" | "dueDay"> &
  Partial<Pick<Bill, "dueDate" | "dueDay">>;

export default function BillModal({
  editing,
  accounts,
  onClose,
  onSave,
}: {
  editing: Bill | null;
  accounts: Account[];
  onClose: () => void;
  onSave: (bill: BillChanges, attempt: Attempt) => Promise<void>;
}) {
  const t = useCopy().bills;
  const { values, errors, busy, update, handleSubmit } = useForm({
    schema: billSchema,
    initial: {
      title: editing?.title ?? "",
      amount: editing ? String(editing.amount) : "",
      repeat: editing?.repeat ?? ("monthly" as string),
      dueDate: editing?.dueDate ?? todayISO(),
      accountId: editing?.accountId ?? "",
    },
    prepare: (v) => ({ ...v, accountId: v.accountId || null }),
    onSubmit: async ({ dueDate, ...bill }, attempt) => {
      const day = Number(dueDate.slice(8));
      const moved = dueDate !== editing?.dueDate;
      await onSave(
        {
          ...bill,
          // Sent only when changed here. Otherwise a new name could undo a
          // payment made on another phone meanwhile.
          ...(moved && { dueDate }),
          // A bill for the 31st shows Feb 28 in February. It stays on the 31st
          // unless the date was changed. When a weekly bill changes to monthly, the
          // database takes the day from the date it has.
          ...(moved && { dueDay: day }),
        },
        attempt,
      );
      onClose();
    },
  });

  return (
    <FormModal
      title={editing ? t.edit : t.add}
      description={t.intro}
      submitLabel={t.save}
      editing={Boolean(editing)}
      busy={busy}
      error={errors.form}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <TextField
        name="title"
        label={t.name}
        data-autofocus
        value={values.title}
        error={errors.title}
        maxLength={LIMITS.title}
        onValue={(title) => update({ title })}
      />
      <AmountField
        name="amount"
        label={t.amount}
        value={values.amount}
        error={errors.amount}
        onValue={(amount) => update({ amount })}
      />
      <DateField
        name="dueDate"
        label={t.due}
        value={values.dueDate}
        error={errors.dueDate}
        onValue={(dueDate) => update({ dueDate })}
      />
      <SelectField
        name="repeat"
        label={t.repeat}
        value={values.repeat}
        error={errors.repeat}
        onValue={(repeat) => update({ repeat })}
      >
        {Object.entries(t.repeats).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </SelectField>
      <AccountField
        name="accountId"
        label={t.from}
        accounts={accounts}
        none={t.noAccount}
        value={values.accountId}
        onValue={(accountId) => update({ accountId })}
      />
    </FormModal>
  );
}
