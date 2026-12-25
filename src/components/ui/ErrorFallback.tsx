"use client";

import { TbAlertTriangle, TbRefresh } from "react-icons/tb";
import Button from "@/components/ui/Button";
import { muted } from "@/lib/styles";

/** Shown when a page or its data can't load. */
export default function ErrorFallback({
  title = "Something went wrong",
  description = "Check your internet, then try again.",
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center min-h-[60vh] px-6 text-center"
    >
      <span className="w-14 h-14 rounded-2xl bg-red-50 dark:bg-red-500/10 flex items-center justify-center text-red-500 mb-4">
        <TbAlertTriangle size={28} aria-hidden />
      </span>
      <h2 className="font-serif text-2xl">{title}</h2>
      <p className={`text-sm mt-1 mb-5 max-w-sm ${muted}`}>{description}</p>
      <Button onClick={onRetry}>
        <TbRefresh size={16} aria-hidden />
        Try again
      </Button>
    </div>
  );
}
