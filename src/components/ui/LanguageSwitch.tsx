"use client";

import { useCopy, useLanguage } from "@/hooks/useCopy";
import { setLanguage } from "@/lib/copy";
import { focusRing } from "@/lib/styles";

const CHOICES = [
  { value: "en", short: "EN", name: "English" },
  { value: "fil", short: "FIL", name: "Filipino" },
] as const;

/** English or Filipino. The choice is kept on this device. */
export default function LanguageSwitch() {
  const copy = useCopy();
  const language = useLanguage();
  return (
    <div
      role="group"
      aria-label={copy.ui.language}
      className="flex shrink-0 rounded-full border border-rule p-1"
    >
      {CHOICES.map(({ value, short, name }) => (
        <button
          key={value}
          type="button"
          lang={value}
          aria-label={name}
          aria-pressed={language === value}
          onClick={() => setLanguage(value)}
          className={`h-7 min-w-10 cursor-pointer rounded-full px-2.5 text-xs font-semibold transition-colors ${focusRing} ${
            language === value ? "bg-brand text-white" : "text-soft hover:text-ink"
          }`}
        >
          {short}
        </button>
      ))}
    </div>
  );
}
