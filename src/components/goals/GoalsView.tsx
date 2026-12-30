"use client";

import { useState } from "react";
import { TbPlus } from "react-icons/tb";
import GoalCard from "@/components/goals/GoalCard";
import GoalModal from "@/components/modals/GoalModal";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import ErrorFallback from "@/components/ui/ErrorFallback";
import PageHeader from "@/components/ui/PageHeader";
import PageSkeleton from "@/components/ui/PageSkeleton";
import SelectionBar from "@/components/ui/SelectionBar";
import { useBulkSelect } from "@/hooks/useBulkSelect";
import { useGoals } from "@/hooks/useGoals";
import { card } from "@/lib/styles";
import type { Goal } from "@/lib/types";

export default function GoalsView() {
  const { goals, loading, failed, retry, add, edit, remove } = useGoals();
  const [form, setForm] = useState<{ editing: Goal | null } | null>(null);
  const [deleting, setDeleting] = useState<string[] | null>(null);
  const select = useBulkSelect(goals.map((g) => g.id));

  if (failed) {
    return <ErrorFallback title="Couldn't load your goals" onRetry={retry} />;
  }
  if (loading) return <PageSkeleton />;

  return (
    <div>
      <PageHeader title="Goals" description="Save for something real.">
        {goals.length > 0 && !select.selecting && (
          <Button variant="secondary" onClick={select.start}>
            Select
          </Button>
        )}
        <Button onClick={() => setForm({ editing: null })}>
          <TbPlus size={18} aria-hidden />
          <span>
            Add <span className="hidden sm:inline">goal</span>
          </span>
        </Button>
      </PageHeader>

      {goals.length === 0 ? (
        <div className={card}>
          <EmptyState
            title="No goals yet"
            description="Set a target and a date, then watch the bar fill up."
          />
        </div>
      ) : (
        <ul className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {goals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              select={select}
              onEdit={() => setForm({ editing: goal })}
              onDelete={() => setDeleting([goal.id])}
            />
          ))}
        </ul>
      )}

      {select.selecting && (
        <SelectionBar
          count={select.selected.length}
          allSelected={select.allSelected}
          onToggleAll={select.toggleAll}
          onCancel={select.exit}
          onDelete={() => setDeleting(select.selected)}
        />
      )}

      {form && (
        <GoalModal
          editing={form.editing}
          onClose={() => setForm(null)}
          onSave={(data, attempt) =>
            form.editing ? edit(form.editing.id, data) : add(data, attempt)
          }
        />
      )}

      {deleting && (
        <ConfirmDialog
          title={
            deleting.length === 1
              ? "Delete goal?"
              : `Delete ${deleting.length} goals?`
          }
          description={
            deleting.length === 1
              ? `"${goals.find((g) => g.id === deleting[0])?.title ?? "This goal"}" will be gone for good.`
              : "They will be gone for good."
          }
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            await remove(deleting);
            select.exit();
          }}
        />
      )}
    </div>
  );
}
