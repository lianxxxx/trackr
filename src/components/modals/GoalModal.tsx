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
      title={editing ? "Edit goal" : "Add goal"}
      description={
        editing ? "Update the details." : "Set something to save for."
      }
      submitLabel={editing ? "Save changes" : "Add"}
      editing={Boolean(editing)}
      busy={busy}
      error={errors.form}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <TextField
        name="title"
        label="Goal title"
        data-autofocus
        value={values.title}
        error={errors.title}
        hint="For example, Japan trip"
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
        label="Target amount (₱)"
        value={values.targetAmount}
        error={errors.targetAmount}
        onValue={(targetAmount) => {
          clearError("currentAmount");
          update({ targetAmount });
        }}
      />
      <AmountField
        name="currentAmount"
        label="Saved so far (₱)"
        value={values.currentAmount}
        error={errors.currentAmount}
        onValue={(currentAmount) => update({ currentAmount })}
      />
      <DateField
        name="deadline"
        label="Target date"
        value={values.deadline}
        error={errors.deadline}
        onValue={(deadline) => update({ deadline })}
      />
    </FormModal>
  );
}
