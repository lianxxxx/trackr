"use client";

import { useRef, useState } from "react";

const LONG_PRESS_MS = 500;

/**
 * Select mode for a list. Start it with a long press on an item or with
 * `start()` (the Select button), then tap items to toggle them.
 */
export function useBulkSelect(ids: string[]) {
  const [selecting, setSelecting] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressed = useRef(false);

  // Only count items that are still on screen.
  const selected = ids.filter((id) => picked.has(id));
  const allSelected = ids.length > 0 && selected.length === ids.length;

  const toggleOne = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const toggleAll = () => setPicked(allSelected ? new Set() : new Set(ids));
  const clear = () => setPicked(new Set());
  const start = () => setSelecting(true);
  const exit = () => {
    setSelecting(false);
    clear();
  };

  const cancelPress = () => {
    if (pressTimer.current) clearTimeout(pressTimer.current);
    pressTimer.current = null;
  };

  // Spread onto each selectable row or card.
  const itemProps = (id: string) => ({
    onPointerDown: () => {
      longPressed.current = false;
      cancelPress();
      pressTimer.current = setTimeout(() => {
        longPressed.current = true;
        setSelecting(true);
        setPicked((prev) => new Set(prev).add(id));
      }, LONG_PRESS_MS);
    },
    onPointerUp: cancelPress,
    onPointerLeave: cancelPress,
    onPointerCancel: cancelPress,
    onClick: () => {
      if (longPressed.current) {
        longPressed.current = false;
        return;
      }
      if (selecting) toggleOne(id);
    },
    // A long press on touch would also open the browser menu.
    onContextMenu: (e: React.MouseEvent) => {
      if (longPressed.current || pressTimer.current) e.preventDefault();
    },
  });

  return {
    selecting,
    selected,
    allSelected,
    isSelected: (id: string) => picked.has(id),
    start,
    toggleOne,
    toggleAll,
    clear,
    exit,
    itemProps,
  };
}
