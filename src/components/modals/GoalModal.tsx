"use client";

import {
  AmountField,
  CategoryField,
  DateField,
  joinCategory,
  splitCategory,
  TextField,
} from "@/components/ui/fields";
import FormModal from "@/components/ui/FormModal";
import { useForm, type Attempt } from "@/hooks/useForm";
import type { GoalInput } from "@/hooks/useGoals";
import { GOAL_CATEGORIES } from "@/lib/categories";
import { useCopy } from "@/hooks/useCopy";
import { goalSchema, LIMITS } from "@/lib/schemas";
import type { Goal } from "@/lib/types";

interface Props {
  editing: Goal | null;
  /** What the form starts with when adding. */
  initial?: Partial<GoalInput>;
  onClose: () => void;
  onSave: (data: GoalInput, attempt: Attempt) => Promise<void>;
}

export default function GoalModal({ editing, initial, onClose, onSave }: Props) {
  const copy = useCopy();
  const t = copy.goals;
  const start = editing ?? initial;
  const { values, errors, busy, update, clearError, handleSubmit } = useForm({
    schema: goalSchema,
    initial: {
      title: start?.title ?? "",
      ...splitCategory(
        start?.category ?? GOAL_CATEGORIES[0],
        GOAL_CATEGORIES,
      ),
      targetAmount: start?.targetAmount ? String(start.targetAmount) : "",
      currentAmount: editing ? String(editing.currentAmount) : "",
      deadline: start?.deadline ?? "",
    },
    prepare: ({ customCategory, ...v }) => ({
      ...v,
      category: joinCategory(v.category, customCategory),
    }),
    onSubmit: async (data, attempt) => {
      await onSave(data, attempt);
      onClose();
    },
  });

  return (
    <FormModal
      title={editing ? t.edit : t.add}
      description={
        editing ? copy.ui.updateDetails : t.form
      }
      submitLabel={editing ? copy.ui.saveChanges : copy.ui.add}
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
        hint={t.nameHint}
        maxLength={LIMITS.title}
        onValue={(title) => update({ title })}
      />
      <CategoryField
        options={GOAL_CATEGORIES}
        value={values.category}
        custom={values.customCategory}
        error={errors.category}
        maxLength={LIMITS.category}
        onChange={(category, customCategory) =>
          update({ category, customCategory })
        }
      />
      <AmountField
        name="targetAmount"
        label={t.target}
        value={values.targetAmount}
        error={errors.targetAmount}
        onValue={(targetAmount) => {
          clearError("currentAmount");
          update({ targetAmount });
        }}
      />
      <AmountField
        name="currentAmount"
        label={t.soFar}
        value={values.currentAmount}
        error={errors.currentAmount}
        onValue={(currentAmount) => update({ currentAmount })}
      />
      <DateField
        name="deadline"
        label={t.date}
        value={values.deadline}
        error={errors.deadline}
        onValue={(deadline) => update({ deadline })}
      />
    </FormModal>
  );
}
