"use client";

import { TbArrowsExchange } from "react-icons/tb";
import {
  AccountField,
  AmountField,
  DateField,
  TextField,
} from "@/components/ui/fields";
import FormModal from "@/components/ui/FormModal";
import { useAccounts } from "@/hooks/useAccounts";
import { useForm } from "@/hooks/useForm";
import { useTransfers } from "@/hooks/useTransfers";
import { useCopy } from "@/hooks/useCopy";
import { todayISO } from "@/lib/dates";
import { LIMITS, transferSchema } from "@/lib/schemas";

export default function TransferModal({
  initial,
  onClose,
  onSaved,
}: {
  initial?: { amount?: number; date?: string };
  onClose: () => void;
  onSaved?: () => void;
}) {
  const copy = useCopy();
  const t = copy.lipat;
  const { accounts } = useAccounts();
  const { add } = useTransfers();
  const { values, errors, busy, update, clearError, handleSubmit } = useForm({
    schema: transferSchema,
    initial: {
      fromAccount: "",
      toAccount: "",
      amount: initial?.amount ? String(initial.amount) : "",
      fee: "",
      date: initial?.date ?? todayISO(),
      note: "",
    },
    onSubmit: async (transfer, attempt) => {
      await add(transfer, attempt);
      onSaved?.();
      onClose();
    },
  });
  return (
    <FormModal
      title={t.title}
      description={t.intro}
      submitLabel={t.submit}
      icon={<TbArrowsExchange size={20} />}
      busy={busy}
      error={errors.form}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <AccountField
        name="fromAccount"
        label={t.from}
        accounts={accounts}
        none={t.pick}
        value={values.fromAccount}
        error={errors.fromAccount}
        onValue={(fromAccount) => {
          clearError("toAccount");
          update({ fromAccount });
        }}
      />
      <AccountField
        name="toAccount"
        label={t.to}
        accounts={accounts}
        none={t.pick}
        value={values.toAccount}
        error={errors.toAccount}
        onValue={(toAccount) => update({ toAccount })}
      />
      <AmountField
        name="amount"
        label={t.amount}
        value={values.amount}
        error={errors.amount}
        onValue={(amount) => update({ amount })}
      />
      <AmountField
        name="fee"
        label={t.fee}
        value={values.fee}
        error={errors.fee}
        onValue={(fee) => update({ fee })}
      />
      <DateField
        name="date"
        label={t.date}
        value={values.date}
        error={errors.date}
        onValue={(date) => update({ date })}
      />
      <TextField
        name="note"
        label={copy.utang.note}
        value={values.note}
        error={errors.note}
        maxLength={LIMITS.note}
        onValue={(note) => update({ note })}
      />
    </FormModal>
  );
}
