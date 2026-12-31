"use client";

import { useTheme } from "next-themes";
import { HiOutlineMoon, HiOutlineSun } from "react-icons/hi2";
import { useMounted } from "@/hooks/useMounted";
import { useCopy } from "@/hooks/useCopy";
import { focusRing } from "@/lib/styles";

export default function ThemeToggle() {
  const copy = useCopy();
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = useMounted() && resolvedTheme === "dark";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={copy.ui.dark}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className={`relative flex items-center rounded-full border border-rule p-1 cursor-pointer ${focusRing}`}
    >
      <span
        className={`absolute left-1 w-7 h-7 rounded-full transition-transform duration-300 ${
          isDark
            ? "translate-x-7 bg-slate-700"
            : "bg-white ring-1 ring-black/5 shadow-sm"
        }`}
      />
      <span className="relative flex items-center justify-center w-7 h-7">
        <HiOutlineSun
          size={15}
          className={isDark ? "text-slate-500" : "text-amber-500"}
        />
      </span>
      <span className="relative flex items-center justify-center w-7 h-7">
        <HiOutlineMoon
          size={14}
          className={isDark ? "text-blue-400" : "text-slate-400"}
        />
      </span>
    </button>
  );
}
