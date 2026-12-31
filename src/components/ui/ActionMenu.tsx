"use client";

import { useEffect, useId, useRef, useState } from "react";
import { TbDots, TbPencil, TbTrash } from "react-icons/tb";
import { useCopy } from "@/hooks/useCopy";
import { focusRing } from "@/lib/styles";

const WIDTH = 144;
const HEIGHT = 92;

/** The "..." menu on a row. `label` names the item for screen readers. */
export default function ActionMenu({
  label,
  onEdit,
  onDelete,
}: {
  label: string;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const copy = useCopy();
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  // The menu is a popover: it floats above everything, and Esc or an outside
  // click closes it. Scrolling closes it too, or it would drift to another row.
  useEffect(() => {
    if (!open) return;
    const close = () => menuRef.current?.hidePopover();
    window.addEventListener("scroll", close, { capture: true, passive: true });
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, { capture: true });
      window.removeEventListener("resize", close);
    };
  }, [open]);

  const place = () => {
    const box = triggerRef.current?.getBoundingClientRect();
    const menu = menuRef.current;
    if (!box || !menu) return;
    const fitsBelow = box.bottom + HEIGHT + 8 < window.innerHeight;
    menu.style.left = `${Math.max(8, box.right - WIDTH)}px`;
    menu.style.top = `${fitsBelow ? box.bottom + 4 : box.top - HEIGHT - 4}px`;
  };

  const choose = (action: () => void) => () => {
    menuRef.current?.hidePopover();
    action();
  };

  const moveFocus = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = Array.from(menuRef.current?.querySelectorAll("button") ?? []);
    const current = items.indexOf(document.activeElement as HTMLButtonElement);
    const step = e.key === "ArrowDown" ? 1 : -1;
    items[(current + step + items.length) % items.length]?.focus();
  };

  const item =
    "flex items-center gap-2 w-full px-4 py-2.5 text-sm cursor-pointer outline-none transition-colors";

  return (
    // Keep presses here from starting a long press on the row behind.
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label={copy.ui.actions(label)}
        aria-haspopup="menu"
        aria-expanded={open}
        popoverTarget={id}
        className={`p-2 rounded-lg hover:bg-well text-soft transition-colors cursor-pointer ${focusRing}`}
      >
        <TbDots size={16} />
      </button>
      <div
        ref={menuRef}
        id={id}
        popover="auto"
        role="menu"
        aria-label={copy.ui.actions(label)}
        onKeyDown={moveFocus}
        onBeforeToggle={(e) => e.newState === "open" && place()}
        onToggle={(e) => {
          const isOpen = e.newState === "open";
          setOpen(isOpen);
          if (isOpen) menuRef.current?.querySelector("button")?.focus({ preventScroll: true });
        }}
        style={{ width: WIDTH }}
        className="fixed inset-auto m-0 overflow-hidden rounded-xl border border-rule bg-face shadow-lg"
      >
        <button
          type="button"
          role="menuitem"
          onClick={choose(onEdit)}
          className={`${item} text-ink hover:bg-well focus:bg-well`}
        >
          <TbPencil size={15} aria-hidden />
          {copy.ui.edit}
        </button>
        <button
          type="button"
          role="menuitem"
          onClick={choose(onDelete)}
          className={`${item} text-bad hover:bg-well focus:bg-well`}
        >
          <TbTrash size={15} aria-hidden />
          {copy.ui.delete}
        </button>
      </div>
    </div>
  );
}
