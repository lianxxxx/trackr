"use client";

import { useState } from "react";
import { TbChevronLeft, TbChevronRight, TbReceipt } from "react-icons/tb";
import ResiboModal from "@/components/insights/ResiboModal";
import s from "@/components/home/money.module.css";
import Button from "@/components/ui/Button";
import { copy } from "@/lib/copy";
import { monthKey, monthLabel, shiftMonth } from "@/lib/dates";
import { formatPeso, sumPesos } from "@/lib/money";
import { monthlySeries, monthSpending } from "@/lib/stats";
import { focusRing } from "@/lib/styles";
import type { Transaction } from "@/lib/types";

const t = copy.insights;
const MONTHS_SHOWN = 6;

/** Where the money of one month went, next to the month before it. */
export default function WhereItWent({
  transactions,
  today,
}: {
  transactions: Transaction[];
  today: string;
}) {
  const current = monthKey(today);
  const [month, setMonth] = useState(current);
  const [printing, setPrinting] = useState(false);
  const { total, before, categories } = monthSpending(transactions, month, today);
  const most = Math.max(...categories.map((c) => c.value), 1);
  const last = monthLabel(shiftMonth(month, -1), true);
  const months = monthlySeries(
    transactions.filter((x) => x.date <= today),
    MONTHS_SHOWN,
    today,
  )
    .filter((m) => m.income > 0 || m.expenses > 0)
    .reverse();
  const oldest = transactions.reduce((min, x) => (x.date < min ? x.date : min), today);

  const step = (by: 1 | -1, label: string, off: boolean) => (
    <button
      type="button"
      aria-label={label}
      disabled={off}
      onClick={() => setMonth(shiftMonth(month, by))}
      className={`cursor-pointer rounded-full p-2.5 hover:bg-well disabled:invisible ${focusRing}`}
    >
      {by === 1 ? <TbChevronRight size={22} /> : <TbChevronLeft size={22} />}
    </button>
  );

  return (
    <div lang="fil" className={`${s.page} ${s.two}`}>
      <section className={s.card}>
        <div className="-mx-2 flex items-center justify-between">
          {step(-1, t.previous, month <= monthKey(oldest))}
          <h2 aria-live="polite" className={s.h2}>
            {monthLabel(month, true)}
          </h2>
          {step(1, t.next, month >= current)}
        </div>
        <p className="mt-3 text-soft">{t.spent}</p>
        <p className="text-[min(2.5rem,11vw)] leading-tight font-bold tabular-nums wrap-anywhere">
          {formatPeso(total)}
        </p>
        <p className="mt-1 text-lg">{t.compare(total, before, last, month === current)}</p>
        <ul className="mt-5 grid gap-4">
          {categories.map((c) => (
            <li key={c.name}>
              <div className="flex flex-wrap justify-between gap-x-3">
                <span className="font-medium wrap-anywhere">{c.name}</span>
                <span className="font-bold tabular-nums">{formatPeso(c.value)}</span>
              </div>
              <div aria-hidden className="mt-1.5 h-3.5 rounded-full bg-well shadow-dent">
                <div
                  className="h-full min-w-3.5 rounded-full bg-brand"
                  style={{ width: `${(c.value / most) * 100}%` }}
                />
              </div>
              <p className="mt-1 text-sm text-soft">{t.lastMonth(c.before, month === current)}</p>
            </li>
          ))}
        </ul>
        {total > 0 && (
          <Button variant="secondary" className="mt-6 w-full" onClick={() => setPrinting(true)}>
            <TbReceipt size={20} aria-hidden /> {copy.resibo.open}
          </Button>
        )}
      </section>
      {months.length > 0 && (
        <section className={s.card}>
          <h2 className={s.h2}>{t.months}</h2>
          <ul className={s.rows}>
            {months.map((m) => {
              const left = sumPesos([m.income, -m.expenses]);
              return (
                <li key={m.key}>
                  <div className={s.rowText}>
                    <p className={s.rowTitle}>{monthLabel(m.key, true)}</p>
                    <p className={s.rowMeta}>{t.inOut(m.income, m.expenses)}</p>
                  </div>
                  <p className="text-right">
                    <span className={`${s.rowMeta} block`}>{left < 0 ? t.short : t.left}</span>
                    <span className={s.rowAmount}>{formatPeso(Math.abs(left))}</span>
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {printing && (
        <ResiboModal
          transactions={transactions}
          month={month}
          today={today}
          onClose={() => setPrinting(false)}
        />
      )}
    </div>
  );
}
