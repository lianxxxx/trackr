import ActionMenu from "@/components/ui/ActionMenu";
import { goalIcon } from "@/components/ui/categoryIcons";
import IconTile from "@/components/ui/IconTile";
import SelectCircle from "@/components/ui/SelectCircle";
import type { useBulkSelect } from "@/hooks/useBulkSelect";
import { daysUntil, formatDate, isValidISODate } from "@/lib/dates";
import { formatPeso } from "@/lib/money";
import { muted } from "@/lib/styles";
import type { Goal } from "@/lib/types";

function timeLeft(deadline: string): string {
  if (!isValidISODate(deadline)) return "No date";
  const days = daysUntil(deadline);
  if (days < 0) return "Overdue";
  if (days === 0) return "Due today";
  return days === 1 ? "1 day left" : `${days} days left`;
}

export default function GoalCard({
  goal,
  select,
  onEdit,
  onDelete,
}: {
  goal: Goal;
  select: ReturnType<typeof useBulkSelect>;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const isComplete = goal.currentAmount >= goal.targetAmount;
  // Round down, so 99.6% doesn't read as 100% before it's done.
  const progress = isComplete
    ? 100
    : Math.max(0, Math.floor((goal.currentAmount / goal.targetAmount) * 100));

  return (
    <li
      {...select.itemProps(goal.id)}
      className={`rounded-2xl p-6 border select-none transition-colors ${
        select.selecting ? "cursor-pointer" : ""
      } ${
        select.isSelected(goal.id)
          ? "bg-blue-50/60 dark:bg-blue-500/5 border-blue-200 dark:border-blue-500/30"
          : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800"
      }`}
    >
      <div className="flex items-center gap-3 mb-5">
        {select.selecting && (
          <SelectCircle
            checked={select.isSelected(goal.id)}
            onToggle={() => select.toggleOne(goal.id)}
            label={`Select ${goal.title}`}
          />
        )}
        <IconTile size="lg">{goalIcon(goal.category)}</IconTile>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold truncate">{goal.title}</p>
          <p className={`text-xs truncate ${muted}`}>
            <span className="capitalize">{goal.category}</span> ·{" "}
            {formatDate(goal.deadline)}
          </p>
        </div>
        <span
          className={`text-xs whitespace-nowrap ${
            isComplete
              ? "font-medium bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 px-2.5 py-1 rounded-full"
              : muted
          }`}
        >
          {isComplete ? "Done 🎉" : timeLeft(goal.deadline)}
        </span>
        {!select.selecting && (
          <ActionMenu label={goal.title} onEdit={onEdit} onDelete={onDelete} />
        )}
      </div>

      <div className="flex justify-between text-xs mb-1.5">
        <span className={muted}>Progress</span>
        <span className="font-medium tabular-nums">{progress}%</span>
      </div>
      <div
        role="progressbar"
        aria-label={`${goal.title} progress`}
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
        className="w-full h-2 mb-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden"
      >
        <div
          className="h-full rounded-full bg-blue-500 transition-all"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div
        className={`flex flex-wrap justify-between gap-x-3 text-xs tabular-nums ${muted}`}
      >
        <span>{formatPeso(goal.currentAmount)} saved</span>
        <span>Target: {formatPeso(goal.targetAmount)}</span>
      </div>
    </li>
  );
}
