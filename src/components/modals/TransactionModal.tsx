"use client";

import { TbTrendingDown, TbTrendingUp } from "react-icons/tb";
import {
  AmountField,
  CategoryField,
  DateField,
  joinCategory,
  SelectField,
  splitCategory,
  TextAreaField,
  TextField,
} from "@/components/ui/fields";
import FormModal from "@/components/ui/FormModal";
import { useForm, type Attempt } from "@/hooks/useForm";
import type { TransactionInput } from "@/hooks/useTransactions";
import { categoriesFor } from "@/lib/categories";
import { todayISO } from "@/lib/dates";
import { LIMITS, transactionSchema } from "@/lib/schemas";
import { focusRing } from "@/lib/styles";
import type { Account, Transaction, TransactionType } from "@/lib/types";

const TYPES = [
  {
    value: "expense",
    label: "Expense",
    icon: <TbTrendingDown size={15} className="text-soft" aria-hidden />,
  },
  {
    value: "income",
    label: "Income",
    icon: <TbTrendingUp size={15} className="text-link" aria-hidden />,
  },
] as const;

interface Props {
  editing: Transaction | null;
  /** What the form starts with when adding. */
  initial?: Partial<TransactionInput>;
  accounts: Account[];
  onClose: () => void;
  onSave: (data: TransactionInput, attempt: Attempt) => Promise<void>;
}

export default function TransactionModal({
  editing,
  initial,
  accounts,
  onClose,
  onSave,
}: Props) {
  const start = editing ?? initial;
  const type: TransactionType = start?.type ?? "expense";
  const { values, errors, busy, update, clearError, handleSubmit } = useForm({
    schema: transactionSchema,
    initial: {
      title: start?.title ?? "",
      amount: start?.amount ? String(start.amount) : "",
      type,
      ...splitCategory(
        start?.category ?? categoriesFor(type)[0],
        categoriesFor(type),
      ),
      date: start?.date ?? todayISO(),
      note: start?.note ?? "",
      accountId: start?.accountId ?? "",
    },
    prepare: ({ customCategory, accountId, ...v }) => ({
      ...v,
      category: joinCategory(v.category, customCategory),
      // null unlinks. undefined means it was never linked, so leave it out.
      accountId: accountId || (editing?.accountId ? null : undefined),
    }),
    onSubmit: async (data, attempt) => {
      await onSave(data, attempt);
      onClose();
    },
  });

  return (
    <FormModal
      title={editing ? "Edit transaction" : "Add transaction"}
      description={
        editing ? "Update the details." : "Record a new income or expense."
      }
      submitLabel={editing ? "Save changes" : "Add"}
      editing={Boolean(editing)}
      busy={busy}
      error={errors.form}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <div
        role="group"
        aria-label="Type"
        className="flex shrink-0 bg-well rounded-xl p-1"
      >
        {TYPES.map(({ value, label, icon }) => (
          <button
            key={value}
            type="button"
            aria-pressed={values.type === value}
            onClick={() => {
              if (values.type === value) return;
              clearError("category");
              update({
                type: value,
                category: categoriesFor(value)[0],
                customCategory: "",
              });
            }}
            className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${focusRing} ${
              values.type === value
                ? "bg-face shadow-key-plain"
                : "text-soft hover:text-ink"
            }`}
          >
            {icon}
            {label}
          </button>
        ))}
      </div>
      <TextField
        name="title"
        label="Title"
        data-autofocus
        value={values.title}
        error={errors.title}
        maxLength={LIMITS.title}
        onValue={(title) => update({ title })}
      />
      <AmountField
        name="amount"
        label="Amount (₱)"
        value={values.amount}
        error={errors.amount}
        onValue={(amount) => update({ amount })}
      />
      <CategoryField
        options={categoriesFor(values.type)}
        value={values.category}
        custom={values.customCategory}
        error={errors.category}
        maxLength={LIMITS.category}
        onChange={(category, customCategory) =>
          update({ category, customCategory })
        }
      />
      {accounts.length > 0 && (
        <SelectField
          name="accountId"
          label="Account (optional)"
          value={values.accountId}
          hint={
            values.accountId
              ? "This account's balance will update too."
              : undefined
          }
          onValue={(accountId) => update({ accountId })}
        >
          <option value="">Not linked</option>
          {accounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name}
            </option>
          ))}
        </SelectField>
      )}
      <DateField
        name="date"
        label="Date"
        value={values.date}
        error={errors.date}
        onValue={(date) => update({ date })}
      />
      <TextAreaField
        name="note"
        label="Note (optional)"
        rows={2}
        value={values.note}
        error={errors.note}
        maxLength={LIMITS.note}
        onValue={(note) => update({ note })}
      />
    </FormModal>
  );
}
