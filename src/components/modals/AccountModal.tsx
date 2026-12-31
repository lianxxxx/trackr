"use client";

import { AmountField, CheckField, SelectField, TextField } from "@/components/ui/fields";
import FormModal from "@/components/ui/FormModal";
import type { AccountInput } from "@/hooks/useAccounts";
import { useForm, type Attempt } from "@/hooks/useForm";
import { useCopy } from "@/hooks/useCopy";
import { accountSchema, LIMITS } from "@/lib/schemas";
import type { Account } from "@/lib/types";

interface Props {
  editing: Account | null;
  onClose: () => void;
  onSave: (data: AccountInput, attempt: Attempt) => Promise<void>;
}

export default function AccountModal({ editing, onClose, onSave }: Props) {
  const copy = useCopy();
  const t = copy.accounts;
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
      title={editing ? t.edit : t.add}
      description={
        editing
          ? copy.ui.updateDetails
          : t.form
      }
      submitLabel={editing ? copy.ui.saveChanges : copy.ui.add}
      editing={Boolean(editing)}
      busy={busy}
      error={errors.form}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <TextField
        name="name"
        label={t.name}
        data-autofocus
        value={values.name}
        error={errors.name}
        hint={t.nameHint}
        maxLength={LIMITS.name}
        onValue={(name) => update({ name })}
      />
      <SelectField
        name="type"
        label={t.type}
        value={values.type}
        error={errors.type}
        onValue={(type) => update({ type })}
      >
        {Object.entries(t.types).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </SelectField>
      <AmountField
        name="balance"
        label={t.balance}
        allowNegative
        value={values.balance}
        error={errors.balance}
        hint={
          values.type === "credit"
            ? t.creditHint
            : undefined
        }
        onValue={(balance) => update({ balance })}
      />
      {values.type !== "credit" && (
        <CheckField
          label={t.spend}
          hint={t.spendHint}
          checked={values.forSpending}
          onValue={(forSpending) => update({ forSpending })}
        />
      )}
    </FormModal>
  );
}
