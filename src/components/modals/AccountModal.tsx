"use client";

import { AmountField, CheckField, SelectField, TextField } from "@/components/ui/fields";
import FormModal from "@/components/ui/FormModal";
import type { AccountInput } from "@/hooks/useAccounts";
import { useForm, type Attempt } from "@/hooks/useForm";
import { ACCOUNT_TYPES } from "@/lib/categories";
import { accountSchema, LIMITS } from "@/lib/schemas";
import type { Account } from "@/lib/types";

interface Props {
  editing: Account | null;
  onClose: () => void;
  onSave: (data: AccountInput, attempt: Attempt) => Promise<void>;
}

export default function AccountModal({ editing, onClose, onSave }: Props) {
  const { values, errors, busy, update, handleSubmit } = useForm({
    schema: accountSchema,
    initial: {
      name: editing?.name ?? "",
      type: editing?.type ?? ("bank" as string),
      balance: editing ? String(editing.balance) : "",
      forSpending: editing?.forSpending ?? true,
    },
    onSubmit: async (data, attempt) => {
      await onSave(data, attempt);
      onClose();
    },
  });

  return (
    <FormModal
      title={editing ? "Edit account" : "Add account"}
      description={
        editing
          ? "Update the details."
          : "Add a bank, e-wallet, cash or credit card."
      }
      submitLabel={editing ? "Save changes" : "Add"}
      editing={Boolean(editing)}
      busy={busy}
      error={errors.form}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <TextField
        name="name"
        label="Account name"
        data-autofocus
        value={values.name}
        error={errors.name}
        hint="For example, BPI Savings"
        maxLength={LIMITS.name}
        onValue={(name) => update({ name })}
      />
      <SelectField
        name="type"
        label="Type"
        value={values.type}
        error={errors.type}
        onValue={(type) => update({ type })}
      >
        {Object.entries(ACCOUNT_TYPES).map(([value, { label }]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </SelectField>
      <AmountField
        name="balance"
        label="Current balance (₱)"
        allowNegative
        value={values.balance}
        error={errors.balance}
        hint={
          values.type === "credit"
            ? "Owe money on this card? Start with a minus, like -5,000."
            : undefined
        }
        onValue={(balance) => update({ balance })}
      />
      {values.type !== "credit" && (
        <CheckField
          label="I spend from this account"
          hint="It counts in Pwede pa. Turn it off for savings."
          checked={values.forSpending}
          onValue={(forSpending) => update({ forSpending })}
        />
      )}
    </FormModal>
  );
}
