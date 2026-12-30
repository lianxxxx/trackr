"use client";

import Link from "next/link";
import { useTheme } from "next-themes";
import { useDemo } from "@/components/demo/DemoProvider";
import type { View } from "@/components/looks/parts";
import { copy } from "@/lib/copy";
import { MOODS, type Mood } from "@/lib/demo";
import { LOOKS, type LookName } from "@/lib/looks";

const control =
  "h-9 rounded-md border border-white/25 bg-transparent px-2.5 text-[13px] text-white outline-offset-2 focus-visible:outline-2 focus-visible:outline-white cursor-pointer";

/** Only for choosing a look. This bar goes away once one is picked. */
export default function DemoBar({ look, view }: { look: LookName; view: View }) {
  const { mood, setMood } = useDemo();
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === "dark";

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 bg-neutral-900 px-3 py-2 font-sans text-[13px] text-white">
      <nav aria-label={copy.demo.looks} className="flex flex-wrap justify-center gap-1">
        {LOOKS.map((l) => (
          <Link
            key={l.name}
            href={`/demo/${l.name}${view === "list" ? "/listahan" : ""}`}
            aria-current={l.name === look ? "true" : undefined}
            className="flex h-9 items-center rounded-md px-2.5 outline-offset-2 focus-visible:outline-2 focus-visible:outline-white aria-[current]:bg-white aria-[current]:text-neutral-900"
          >
            {l.title}
          </Link>
        ))}
      </nav>
      <div className="flex gap-2">
        <select
          aria-label={copy.demo.mood}
          value={mood}
          onChange={(e) => setMood(e.target.value as Mood)}
          className={`${control} [&>option]:text-black`}
        >
          {MOODS.map((m) => (
            <option key={m} value={m}>
              {copy.demo.moods[m]}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setTheme(dark ? "light" : "dark")}
          className={control}
        >
          {dark ? copy.demo.light : copy.demo.dark}
        </button>
      </div>
    </div>
  );
}
