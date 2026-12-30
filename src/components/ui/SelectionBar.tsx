import Button from "@/components/ui/Button";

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
  return (
    <div className="fixed z-40 inset-x-0 md:left-(--sidebar-w) bottom-[max(1rem,env(safe-area-inset-bottom))] md:bottom-6 flex justify-center px-3 pointer-events-none">
      <div
        role="toolbar"
        aria-label="Selected items"
        className="pointer-events-auto flex w-full max-w-lg flex-wrap items-center justify-between gap-2 rounded-2xl sm:rounded-full border border-rule bg-face p-2 pl-4 shadow-lg"
      >
        <p aria-live="polite" className="text-sm font-medium tabular-nums">
          {count} selected
        </p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleAll}
            className="px-2 py-2 text-sm font-medium text-link hover:underline cursor-pointer rounded-full"
          >
            {allSelected ? "Clear" : "Select all"}
          </button>
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="danger" disabled={count === 0} onClick={onDelete}>
            Delete
          </Button>
        </div>
      </div>
    </div>
  );
}
