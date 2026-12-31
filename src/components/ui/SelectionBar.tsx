import Button from "@/components/ui/Button";
import { useCopy } from "@/hooks/useCopy";

/**
 * The bar at the bottom while selecting. Centered on the content area (right
 * of the sidebar) through --sidebar-w from the dashboard shell.
 */
export default function SelectionBar({
  count,
  allSelected,
  onToggleAll,
  onCancel,
  onDelete,
}: {
  count: number;
  allSelected: boolean;
  onToggleAll: () => void;
  onCancel: () => void;
  onDelete: () => void;
}) {
  const copy = useCopy();
  return (
    <div className="fixed z-40 inset-x-0 md:left-(--sidebar-w) bottom-[max(1rem,env(safe-area-inset-bottom))] md:bottom-6 flex justify-center px-3 pointer-events-none">
      <div
        role="toolbar"
        aria-label={copy.ui.selectedItems}
        className="pointer-events-auto flex w-full max-w-lg flex-wrap items-center justify-between gap-2 rounded-2xl sm:rounded-full border border-rule bg-face p-2 pl-4 shadow-lg"
      >
        <p aria-live="polite" className="text-sm font-medium tabular-nums">
          {copy.ui.selected(count)}
        </p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleAll}
            className="px-2 py-2 text-sm font-medium text-link hover:underline cursor-pointer rounded-full"
          >
            {allSelected ? copy.ui.clear : copy.ui.selectAll}
          </button>
          <Button variant="secondary" onClick={onCancel}>
            {copy.form.cancel}
          </Button>
          <Button variant="danger" disabled={count === 0} onClick={onDelete}>
            {copy.ui.delete}
          </Button>
        </div>
      </div>
    </div>
  );
}
