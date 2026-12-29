"use client";

import { Archivo } from "next/font/google";
import { useState } from "react";
import { useDemo } from "@/components/demo/DemoProvider";
import { copy, MONTHS, WEEKDAYS, WEEKDAYS_SHORT } from "@/lib/copy";
import { addDays, weekdayOf } from "@/lib/dates";
import { groupByDay, type HomeDay } from "@/lib/home";
import { formatPeso } from "@/lib/money";
import type { Transaction } from "@/lib/types";
import s from "./kalendaryo.module.css";
import { BigNumber, Brand, MathSteps, signed, Tabs, type LookProps } from "./parts";
import QuickAdd from "./QuickAdd";

const archivo = Archivo({ subsets: ["latin", "latin-ext"], axes: ["wdth"], preload: false });

const dayNumber = (iso: string) => Number(iso.slice(8));
const monthName = (iso: string) => MONTHS[Number(iso.slice(5, 7)) - 1];

export default function Kalendaryo(props: LookProps) {
  const { home } = useDemo();
  return (
    <div className={`${archivo.className} ${s.look}`} data-tone={home.tone}>
      <header className={s.top}>
        <Brand className={s.brand} />
        <Tabs {...props} className={s.topTabs} />
      </header>
      <main className={s.main}>{props.view === "home" ? <Home /> : <List />}</main>
      <div className={s.bar}>
        <QuickAdd styles={s} />
        <Tabs {...props} className={s.tabs} />
      </div>
    </div>
  );
}

function Home() {
  const { home, today, data } = useDemo();
  const { pwede, peligro, days } = home;
  return (
    <div className={s.wall}>
      <section className={s.sheet} aria-labelledby="kal-label">
        <p className={s.date}>
          <span>{WEEKDAYS[weekdayOf(today)]}</span>
          <span>
            {monthName(today)} {dayNumber(today)}
          </span>
        </p>
        <h1 id="kal-label" className={s.label}>
          {copy.pwede.label}
        </h1>
        <div className={s.numberBox}>
          <BigNumber amount={pwede.today} className={s.number} />
        </div>
        <p className={s.danger}>{copy.peligro(peligro, pwede.end)}</p>
        <p className={s.line}>{copy.pwede.line(pwede)}</p>
        <details className={s.details}>
          <summary>{copy.math.open}</summary>
          <MathSteps pwede={pwede} styles={s} />
        </details>
        {/* On a laptop there is room to always show the math. */}
        <div className={s.solution}>
          <MathSteps pwede={pwede} styles={s} />
        </div>
      </section>

      <section className={s.month} aria-label={`${monthName(today)} hanggang sahod`}>
        <h2 className={s.monthName}>
          {[...new Set([monthName(today), monthName(pwede.end)])].join(", ")}
        </h2>
        <Weeks days={days} today={today} />
      </section>

      <section className={s.recent}>
        <h2 className={s.h2}>{copy.list.recent}</h2>
        <Entries entries={data.transactions.slice(0, 5)} />
      </section>
    </div>
  );
}

/** Whole weeks, from the one with today to the one with payday. */
function Weeks({ days, today }: { days: HomeDay[]; today: string }) {
  const end = days[days.length - 1].date;
  const first = addDays(today, -weekdayOf(today));
  const count = Math.ceil((days.length + weekdayOf(today)) / 7) * 7;
  const byDate = new Map(days.map((d) => [d.date, d]));
  return (
    <ol className={s.weeks}>
      {WEEKDAYS_SHORT.map((name) => (
        <li key={name} aria-hidden className={s.weekday}>
          {name}
        </li>
      ))}
      {Array.from({ length: count }, (_, i) => {
        const date = addDays(first, i);
        const day = byDate.get(date);
        const past = date < today;
        const notes = [
          day?.isToday && "Ngayon",
          day?.isPayday && "Sahod",
          day?.runsOut && "Ubos",
          ...(day?.bills.map((b) => b.title) ?? []),
        ].filter(Boolean);
        return (
          <li
            key={date}
            className={s.day}
            data-past={past || undefined}
            data-after={date > end || undefined}
            data-today={day?.isToday || undefined}
            data-payday={day?.isPayday || undefined}
            data-out={day?.runsOut || undefined}
            aria-hidden={!day}
          >
            <span className={s.dayNumber}>{dayNumber(date)}</span>
            {notes.length > 0 && <span className={s.dayNote}>{notes[0]}</span>}
            {notes.length > 1 && <span className="sr-only">, {notes.slice(1).join(", ")}</span>}
            {day?.isPayday && (
              <svg className={s.circle} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
                <path d="M62 7C30 2 6 22 6 50c0 30 24 44 48 43 27-1 42-20 41-45C94 22 72 6 40 11" />
              </svg>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function Entries({ entries }: { entries: Transaction[] }) {
  const { data } = useDemo();
  return (
    <ul className={s.entries}>
      {entries.map((t) => (
        <li key={t.id}>
          <span className={s.entryTitle}>{t.title}</span>
          <span className={s.entryMeta}>
            {[t.category, data.accounts.find((a) => a.id === t.accountId)?.name]
              .filter(Boolean)
              .join(", ")}
          </span>
          <span className={s.entryAmount} data-type={t.type}>
            {signed(t)}
          </span>
        </li>
      ))}
    </ul>
  );
}

function List() {
  const { data, today } = useDemo();
  const [search, setSearch] = useState("");
  const groups = groupByDay(data.transactions, search);
  return (
    <div className={s.listSheet}>
      <div className={s.listTop}>
        <h1 className={s.listTitle}>{copy.list.title}</h1>
        <input
          type="search"
          className={s.search}
          aria-label={copy.list.search}
          placeholder={copy.list.search}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {groups.length === 0 && <p className={s.none}>{copy.list.none}</p>}
      {groups.map((g) => (
        <section key={g.date} className={s.group}>
          <h2 className={s.groupDate} data-sunday={weekdayOf(g.date) === 0 || undefined}>
            <span className={s.groupNumber}>{dayNumber(g.date)}</span>
            <span className={s.groupName}>
              {copy.day(g.date, today, addDays(today, -1)).split(",")[0]}
              <small>{monthName(g.date)}</small>
            </span>
          </h2>
          <div>
            <Entries entries={g.entries} />
            <p className={s.groupTotal}>{g.spent > 0 ? formatPeso(g.spent) : ""}</p>
          </div>
        </section>
      ))}
    </div>
  );
}
