"use client";

import { Shantell_Sans } from "next/font/google";
import Link from "next/link";
import { useDemo } from "@/components/demo/DemoProvider";
import { copy } from "@/lib/copy";
import { addDays } from "@/lib/dates";
import { groupByDay, type DayGroup } from "@/lib/home";
import { formatPeso } from "@/lib/money";
import s from "./kwaderno.module.css";
import { BigNumber, Brand, MathSteps, signed, Tabs, useSearch, type LookProps } from "./parts";
import QuickAdd from "./QuickAdd";

const hand = Shantell_Sans({ subsets: ["latin", "latin-ext"], preload: false });

export default function Kwaderno(props: LookProps) {
  const { home, data } = useDemo();
  const [search, setSearch] = useSearch();
  const isHome = props.view === "home";
  // A notebook is written downward, so the newest entry sits just above the
  // empty line. The full list is for looking back, so there the newest is first.
  // Days of the last entries written, so one dated last week still shows up.
  const recent = new Set(data.transactions.slice(0, 7).map((t) => t.date));
  const groups = isHome
    ? groupByDay(data.transactions, data.accounts)
        .filter((g) => recent.has(g.date))
        .reverse()
        .map((g) => ({ ...g, entries: [...g.entries].reverse() }))
    : groupByDay(data.transactions, data.accounts, search);

  return (
    <div className={`${hand.className} ${s.look}`} data-tone={home.tone}>
      <main className={s.book} data-view={props.view}>
        <div className={s.page}>
          <header className={s.top}>
            <Brand className={s.brand} />
            <Tabs {...props} className={s.topTabs} />
          </header>
          {isHome ? <Answer /> : <SideNote />}
        </div>
        <div className={s.page}>
          <div className={s.listTop}>
            {isHome ? (
              <>
                <h2 className={s.h2}>{copy.list.recent}</h2>
                <Link href={`${props.base}/listahan`} className={s.link}>
                  {copy.list.all}
                </Link>
              </>
            ) : (
              <>
                <h1 className={s.h2}>{copy.list.title}</h1>
                <input
                  type="search"
                  className={s.search}
                  aria-label={copy.list.search}
                  placeholder={copy.list.search}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </>
            )}
          </div>
          {groups.length === 0 && <p>{copy.list.none}</p>}
          {groups.map((g) => (
            <Day
              key={g.date}
              group={g}
              heading={isHome ? "h3" : "h2"}
              latest={g.date === data.transactions[0]?.date}
            />
          ))}
          <div className={s.bar}>
            <QuickAdd styles={s} />
            <Tabs {...props} className={s.tabs} />
          </div>
        </div>
      </main>
    </div>
  );
}

function Answer() {
  const { home } = useDemo();
  const { pwede } = home;
  const [lead, rest] = copy.underNumber(home);
  return (
    <section>
      <h1 className={s.label}>{copy.pwede.label}</h1>
      <div className={s.numberBox}>
        <BigNumber amount={pwede.today} className={s.number} />
      </div>
      <p className={s.danger}>{lead}</p>
      <p className={s.line}>{rest}</p>
      <details className={s.details}>
        <summary>{copy.math.open}</summary>
        <MathSteps pwede={pwede} styles={s} />
      </details>
      {/* On a laptop there is room to always show the solution. */}
      <div className={s.solution}>
        <MathSteps pwede={pwede} styles={s} />
      </div>
    </section>
  );
}

/** Beside the full list on a laptop, so the number never goes away. */
function SideNote() {
  const { home } = useDemo();
  return (
    <aside className={s.side}>
      <p className={s.label}>{copy.pwede.label}</p>
      <p className={s.sideNumber}>{formatPeso(Math.floor(home.pwede.today))}</p>
      <p className={s.line}>{copy.pwede.line(home.pwede)}</p>
    </aside>
  );
}

function Day({
  group,
  heading: Heading,
  latest,
}: {
  group: DayGroup;
  heading: "h2" | "h3";
  latest: boolean;
}) {
  const { data, today } = useDemo();
  return (
    <section className={s.day} data-latest={latest || undefined}>
      <Heading className={s.dayName}>
        <span>{copy.day(group.date, today, addDays(today, -1))}</span>
        {group.spent > 0 && <span>{formatPeso(group.spent)}</span>}
      </Heading>
      <ul>
        {group.entries.map((t) => (
          <li key={t.id} className={s.entry}>
            <span className={s.entryTitle}>
              {t.title}{" "}
              <small>{data.accounts.find((a) => a.id === t.accountId)?.name ?? t.category}</small>
            </span>
            <span className={s.entryAmount} data-type={t.type}>
              {signed(t)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
