"use client";

import { useEffect, useState } from "react";
import { TbAlertCircle, TbCircleCheck, TbX } from "react-icons/tb";
import type { Toast } from "@/lib/types";

// Errors stay longer so there is time to read them.
const VISIBLE_MS = { success: 3000, error: 7000 };
const FADE_MS = 300;

function ToastItem({
  toast,
  onDismiss,
}: {
  toast: Toast;
  onDismiss: (id: string) => void;
}) {
  const [visible, setVisible] = useState(false);
  const isSuccess = toast.type === "success";

  useEffect(() => {
    const frame = requestAnimationFrame(() => setVisible(true));
    const hide = setTimeout(() => setVisible(false), VISIBLE_MS[toast.type]);
    const remove = setTimeout(
      () => onDismiss(toast.id),
      VISIBLE_MS[toast.type] + FADE_MS,
    );
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(hide);
      clearTimeout(remove);
    };
  }, [toast.id, toast.type, onDismiss]);

  return (
    <div
      className={`pointer-events-auto flex items-center gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-3 w-72 max-w-full shadow-lg transition-all duration-300 ${
        visible ? "opacity-100 translate-x-0" : "opacity-0 translate-x-4"
      }`}
    >
      <span
        aria-hidden
        className={`w-7 h-7 rounded-lg shrink-0 flex items-center justify-center ${
          isSuccess
            ? "bg-blue-50 dark:bg-blue-500/10 text-blue-500"
            : "bg-red-50 dark:bg-red-500/10 text-red-500"
        }`}
      >
        {isSuccess ? <TbCircleCheck size={16} /> : <TbAlertCircle size={16} />}
      </span>
      <p className="flex-1 text-sm font-medium text-slate-700 dark:text-slate-200 leading-snug">
        {toast.message}
      </p>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => onDismiss(toast.id)}
        className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition-colors cursor-pointer shrink-0"
      >
        <TbX size={14} />
      </button>
    </div>
  );
}

// Always on the page, so screen readers notice when a message is added.
export default function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: Toast[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-4 right-4 left-4 md:top-6 md:right-6 z-60 flex flex-col gap-2 items-end pointer-events-none"
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
