"use client";

import { Archivo, Bungee } from "next/font/google";
import { useDemo } from "@/components/demo/DemoProvider";
import { copy } from "@/lib/copy";
import { addDays, formatShortDate } from "@/lib/dates";
import { groupByDay, type HomeDay } from "@/lib/home";
import { formatPeso } from "@/lib/money";
import type { Transaction } from "@/lib/types";
import s from "./byahe.module.css";
import { BigNumber, Brand, MathSteps, signed, Tabs, useSearch, type LookProps } from "./parts";
import QuickAdd from "./QuickAdd";

const sign = Bungee({ weight: "400", subsets: ["latin", "latin-ext"], preload: false, variable: "--sign" });
const text = Archivo({ subsets: ["latin", "latin-ext"], preload: false });

export default function Byahe(props: LookProps) {
  const { home } = useDemo();
  return (
    <div className={`${text.className} ${sign.variable} ${s.look}`} data-tone={home.tone}>
      <header className={s.top}>
        <Brand className={s.brand} />
        <Tabs {...props} className={s.topTabs} />
      </header>
      <main>{props.view === "home" ? <Home /> : <List />}</main>
      <div className={s.bar}>
        <QuickAdd styles={s} />
        <Tabs {...props} className={s.tabs} />
      </div>
    </div>
  );
}

function Home() {
  const { home, data } = useDemo();
  const { pwede, days } = home;
  const [lead, rest] = copy.underNumber(home);
  return (
    <>
      <section className={s.hero}>
        <div className={s.board}>
          <h1 className={s.label}>{copy.pwede.label}</h1>
          <div className={s.numberBox}>
            <BigNumber amount={pwede.today} className={s.number} />
          </div>
          <p className={s.ends}>
            <span>{copy.route.today}</span>
            <span aria-hidden className={s.arrow} />
            <span>{copy.route.paydayOn(pwede.end)}</span>
          </p>
        </div>
        <div>
          <p className={s.danger}>{lead}</p>
          <p className={s.line}>{rest}</p>
          <details className={s.details}>
            <summary>{copy.math.open}</summary>
            <MathSteps pwede={pwede} styles={s} />
          </details>
        </div>
      </section>
      <div className={s.road}>
        <Route days={days} />
        <section className={s.recent}>
          <h2 className={s.h2}>{copy.list.recent}</h2>
          <Entries entries={data.transactions.slice(0, 6)} />
        </section>
      </div>
    </>
  );
}

/** Only the days where something happens, with the days between them. */
function Route({ days }: { days: HomeDay[] }) {
  const stops = days.flatMap((day, index) => {
    const names = [
      day.isToday && copy.route.today,
      ...day.bills.map((b) => `${b.title} ${formatPeso(b.amount)}`),
      day.runsOut && copy.route.outLong,
      day.isPayday && copy.route.payday,
    ].filter((n): n is string => !!n);
    return names.length > 0 ? [{ ...day, index, names }] : [];
  });
  return (
    <section>
      <h2 className={s.h2}>{copy.route.title}</h2>
      <ol className={s.route}>
        {stops.map((stop, i) => {
          const gap = stop.index - (stops[i - 1]?.index ?? 0);
          return (
            <li
              key={stop.date}
              className={s.stop}
              data-end={stop.isToday || stop.isPayday || undefined}
              data-out={stop.runsOut || undefined}
            >
              {gap > 0 && <span className={s.gap}>{copy.route.gap(gap)}</span>}
              <span className={s.stopNames}>
                {stop.names.map((n) => (
                  <span key={n}>{n}</span>
                ))}
              </span>
              <span className={s.stopDate}>{formatShortDate(stop.date)}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Entries({ entries }: { entries: Transaction[] }) {
  const { data } = useDemo();
  return (
    <ul className={s.entries}>
      {entries.map((t) => (
        <li key={t.id}>
          <span className={s.entryAmount} data-type={t.type}>
            {signed(t)}
          </span>
          <span className={s.entryText}>
            <span className={s.entryTitle}>{t.title}</span>
            <span className={s.entryMeta}>
              {data.accounts.find((a) => a.id === t.accountId)?.name ?? t.category}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function List() {
  const { data, today } = useDemo();
  const [search, setSearch] = useSearch();
  const groups = groupByDay(data.transactions, data.accounts, search);
  return (
    <>
      <div className={s.listHero}>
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
      <div className={s.listBody}>
        {groups.length === 0 && <p>{copy.list.none}</p>}
        {groups.map((g) => (
          <section key={g.date} className={s.group}>
            <h2 className={s.groupDate}>
              <span>{copy.day(g.date, today, addDays(today, -1))}</span>
              <span>{copy.list.spent(g.spent)}</span>
            </h2>
            <Entries entries={g.entries} />
          </section>
        ))}
      </div>
    </>
  );
}
