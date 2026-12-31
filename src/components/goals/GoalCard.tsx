import ActionMenu from "@/components/ui/ActionMenu";
import { goalIcon } from "@/components/ui/categoryIcons";
import IconTile from "@/components/ui/IconTile";
import SelectCircle from "@/components/ui/SelectCircle";
import type { useBulkSelect } from "@/hooks/useBulkSelect";
import { useCopy } from "@/hooks/useCopy";
import type { Copy } from "@/lib/copy/en";
import { daysUntil, formatDate, isValidISODate } from "@/lib/dates";
import { formatPeso, sumPesos } from "@/lib/money";
import { card, muted } from "@/lib/styles";
import type { Goal } from "@/lib/types";

function timeLeft(deadline: string, t: Copy["goals"]): string {
  if (!isValidISODate(deadline)) return t.noDate;
  const days = daysUntil(deadline);
  if (days < 0) return t.overdue(formatDate(deadline));
  if (days === 0) return t.today;
  return t.left(formatDate(deadline), days);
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
  const copy = useCopy();
  const t = copy.goals;
  const isComplete = goal.currentAmount >= goal.targetAmount;
  // Round down, so 99.6% doesn't read as 100% before it's done.
  const progress = isComplete
    ? 100
    : Math.max(0, Math.floor((goal.currentAmount / goal.targetAmount) * 100));

  return (
    <li
      {...select.itemProps(goal.id)}
      className={`${card} p-5 sm:p-6 select-none ${
        select.selecting ? "cursor-pointer" : ""
      } ${select.isSelected(goal.id) ? "border-link! bg-tint" : ""}`}
    >
      <div className="flex flex-wrap items-center gap-3 mb-5">
        {select.selecting && (
          <SelectCircle
            checked={select.isSelected(goal.id)}
            onToggle={() => select.toggleOne(goal.id)}
            label={copy.ui.selectOne(goal.title)}
          />
        )}
        <IconTile size="lg">{goalIcon(goal.category)}</IconTile>
        <div className="min-w-0 flex-[1_1_8rem]">
          <h2 className="font-semibold wrap-anywhere">{goal.title}</h2>
          <p className={`text-sm wrap-anywhere ${muted}`}>
            <span className="capitalize">{goal.category}</span> ·{" "}
            {isComplete ? t.done : timeLeft(goal.deadline, t)}
          </p>
        </div>
        {!select.selecting && (
          <ActionMenu label={goal.title} onEdit={onEdit} onDelete={onDelete} />
        )}
      </div>

      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 tabular-nums">
        <span className="text-xl font-semibold">{formatPeso(goal.currentAmount)}</span>
        <span className={muted}>{t.of(formatPeso(goal.targetAmount))}</span>
      </div>
      <div
        role="progressbar"
        aria-label={t.progress(goal.title)}
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 w-full overflow-hidden rounded-full bg-well"
      >
        <div
          className="h-full rounded-full bg-brand transition-[width]"
          style={{ width: `${progress}%` }}
        />
      </div>
      <p className={`mt-2 text-sm ${muted}`}>
        {t.saved(progress)}
        {!isComplete && `, ${t.toGo(formatPeso(sumPesos([goal.targetAmount, -goal.currentAmount])))}`}
      </p>
    </li>
  );
}
