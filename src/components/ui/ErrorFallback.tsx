"use client";

import { TbAlertTriangle, TbRefresh } from "react-icons/tb";
import Button from "@/components/ui/Button";
import { useCopy } from "@/hooks/useCopy";
import { muted } from "@/lib/styles";

/** Shown when a page or its data can't load. */
export default function ErrorFallback({
  title,
  description,
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry: () => void;
}) {
  const copy = useCopy();
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center min-h-[60vh] px-6 text-center"
    >
      <span className="w-14 h-14 rounded-2xl bg-red-50 dark:bg-red-500/10 flex items-center justify-center text-bad mb-4">
        <TbAlertTriangle size={28} aria-hidden />
      </span>
      <h2 className="font-serif text-2xl">{title ?? copy.ui.wrong}</h2>
      <p className={`text-sm mt-1 mb-5 max-w-sm ${muted}`}>{description ?? copy.ui.checkInternet}</p>
      <Button onClick={onRetry}>
        <TbRefresh size={16} aria-hidden />
        {copy.ui.again}
      </Button>
    </div>
  );
}
