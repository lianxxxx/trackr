"use client";

import { useId, useLayoutEffect, useRef } from "react";
import { TbX } from "react-icons/tb";
import IconTile from "@/components/ui/IconTile";
import { focusRing, muted } from "@/lib/styles";
import { useCopy } from "@/hooks/useCopy";

interface Props {
  title: string;
  description?: string;
  icon: React.ReactNode;
  tone?: "blue" | "red";
  /** Forms fill the screen on phones. Short questions stay as a small card. */
  fullOnPhone?: boolean;
  /** Off for forms, so a stray click can't throw away what was typed. */
  closeOnBackdrop?: boolean;
  /** While saving, Esc and the close button do nothing. */
  busy?: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

// The native <dialog> keeps focus inside, closes on Esc and returns focus to
// the button that opened it. Render it only while it should be open. Put
// data-autofocus on the element to focus first: React's autoFocus runs too
// early, before the dialog is showing.
export default function Modal({
  title,
  description,
  icon,
  tone = "blue",
  fullOnPhone = false,
  closeOnBackdrop = false,
  busy = false,
  onClose,
  children,
}: Props) {
  const copy = useCopy();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  // A layout effect, so close() runs while the dialog is still on the page.
  // After that it's too late for the browser to give focus back.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    dialog?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      onClose={() => {
        if (!ref.current?.open) onClose();
      }}
      onMouseDown={(e) => {
        if (closeOnBackdrop && !busy && e.target === ref.current) onClose();
      }}
      className={`m-auto bg-face text-ink shadow-2xl border-rule ${
        fullOnPhone
          ? "w-full h-full max-w-none max-h-none sm:h-fit sm:max-w-md sm:max-h-[90dvh] sm:rounded-2xl sm:border"
          : "w-[calc(100%-2rem)] max-w-sm max-h-[90dvh] rounded-2xl border"
      }`}
    >
      <div className="flex max-h-[inherit] h-full flex-col">
        <header className="flex items-start justify-between gap-3 px-6 pt-6 pb-4 shrink-0">
          <div className="flex min-w-0 items-center gap-3">
            <IconTile tone={tone}>{icon}</IconTile>
            <div className="min-w-0 wrap-anywhere">
              <h1 id={titleId} className="font-serif text-xl leading-tight">
                {title}
              </h1>
              {description && (
                <p id={descriptionId} className={`text-xs mt-0.5 ${muted}`}>
                  {description}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            aria-label={copy.ui.close}
            disabled={busy}
            onClick={onClose}
            className={`p-2 -mr-2 -mt-1 rounded-lg hover:bg-well transition-colors cursor-pointer ${muted} ${focusRing}`}
          >
            <TbX size={18} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
