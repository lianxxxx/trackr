"use client";

import Link from "next/link";
import { useState } from "react";
import TrackrMark from "@/components/TrackrMark";
import { useDemo } from "@/components/demo/DemoProvider";
import { copy } from "@/lib/copy";
import { formatPeso } from "@/lib/money";
import type { PwedePa } from "@/lib/pwedePa";
import type { Transaction } from "@/lib/types";
import type { Styles } from "./QuickAdd";

export type View = "home" | "list";

export interface LookProps {
  view: View;
  /** The address of this look, such as /demo/kalendaryo. */
  base: string;
}

export function Brand({ className }: { className?: string }) {
  return (
    <span className={className}>
      <TrackrMark />
      <span>Trackr</span>
    </span>
  );
}

export function Tabs({ view, base, className }: LookProps & { className?: string }) {
  const tabs = [
    { key: "home", href: base, label: copy.nav.home },
    { key: "list", href: `${base}/listahan`, label: copy.nav.list },
  ];
  return (
    <nav aria-label="Trackr" className={className}>
      {tabs.map((tab) => (
        <Link key={tab.key} href={tab.href} aria-current={view === tab.key ? "page" : undefined}>
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}

/** The big number in whole pesos, rounded down. --len lets it fill the width. */
export function BigNumber({ amount, className }: { amount: number; className?: string }) {
  const text = formatPeso(Math.floor(amount));
  return (
    <strong className={className} style={{ "--len": text.length } as React.CSSProperties}>
      {text}
    </strong>
  );
}

export function MathSteps({ pwede, styles: s }: { pwede: PwedePa; styles: Styles }) {
  const total = copy.math.total(pwede);
  return (
    <dl className={s.math}>
      {copy.math.lines(pwede).map((line) => (
        <div key={line.label}>
          <dt>{line.label}</dt>
          <dd>{line.value}</dd>
        </div>
      ))}
      <div className={s.mathTotal}>
        <dt>{total.label}</dt>
        <dd>{total.value}</dd>
      </div>
    </dl>
  );
}

/** Search text that clears itself when an entry is added, so the new one shows. */
export function useSearch(): [string, (text: string) => void] {
  const newest = useDemo().data.transactions[0]?.id;
  const [search, setSearch] = useState({ text: "", newest });
  return [
    search.newest === newest ? search.text : "",
    (text) => setSearch({ text, newest }),
  ];
}

export const signed = (t: Pick<Transaction, "type" | "amount">) =>
  `${t.type === "income" ? "+" : ""}${formatPeso(t.amount)}`;
