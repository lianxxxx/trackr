import { useCopy } from "@/hooks/useCopy";

/** Holds the place of a page while it loads. */
export default function PageSkeleton() {
  const copy = useCopy();
  return (
    <div role="status" className="grid animate-pulse gap-5">
      <span className="sr-only">{copy.ui.loading}</span>
      <div className="h-12 w-48 rounded-2xl bg-well" />
      <div className="h-40 rounded-2xl bg-well" />
      <div className="h-64 rounded-2xl bg-well" />
    </div>
  );
}
