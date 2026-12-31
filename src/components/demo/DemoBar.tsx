"use client";

import Link from "next/link";
import { useDemo } from "@/components/demo/DemoProvider";
import { useCopy, useLanguage } from "@/hooks/useCopy";
import { MOODS, type Mood } from "@/lib/demo";

const control =
  "flex h-9 items-center rounded-md border border-white/25 px-2.5 outline-offset-2 focus-visible:outline-2 focus-visible:outline-white cursor-pointer";

/** Says the data is made up, and lets you try each situation. */
export default function DemoBar() {
  const copy = useCopy();
  const { mood, setMood } = useDemo();
  return (
    <div
      data-demo-bar
      lang={useLanguage()}
      className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 bg-neutral-900 px-3 py-2 text-[13px] text-white"
    >
      <p>{copy.demo.note}</p>
      <div className="flex flex-wrap gap-2">
        <select
          aria-label={copy.demo.mood}
          value={mood}
          onChange={(e) => setMood(e.target.value as Mood)}
          className={`${control} bg-transparent [&>option]:text-black`}
        >
          {MOODS.map((m) => (
            <option key={m} value={m}>
              {copy.demo.moods[m]}
            </option>
          ))}
        </select>
        <Link href="/register" className={control}>
          {copy.demo.join}
        </Link>
      </div>
    </div>
  );
}
