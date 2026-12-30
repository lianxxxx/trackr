"use client";

import Link from "next/link";
import { HiOutlineArrowsRightLeft } from "react-icons/hi2";
import { RxDashboard } from "react-icons/rx";
import DemoBar from "@/components/demo/DemoBar";
import { useDemo } from "@/components/demo/DemoProvider";
import { transactionIcon } from "@/components/ui/categoryIcons";
import { copy } from "@/lib/copy";
import { addDays, formatShortDate } from "@/lib/dates";
import { groupByDay, type HomeDay } from "@/lib/home";
import { formatPeso } from "@/lib/money";
import type { Transaction } from "@/lib/types";
import s from "./money.module.css";
import { Brand, MathSteps, signed, useSearch, type LookProps } from "./parts";
import QuickAdd from "./QuickAdd";

/** The Trackr people know (blue, slate, DM Serif, pills), made of solid pieces. */
export default function MoneyApp(props: LookProps) {
  const { home } = useDemo();
  return (
    <>
      <DemoBar />
      <div className={s.look} data-tone={home.tone}>
      <aside className={s.sidebar}>
        <Brand className={s.brand} />
        <Nav {...props} className={s.sideNav} />
      </aside>
      <div className={s.body}>
        <header className={s.top}>
          <Brand className={s.brand} />
        </header>
        <main className={s.main}>{props.view === "home" ? <Home base={props.base} /> : <List />}</main>
      </div>
      <div className={s.bar}>
        <QuickAdd styles={s} />
        <Nav {...props} className={s.tabs} />
      </div>
      </div>
    </>
  );
}

function Nav({ view, base, className }: LookProps & { className: string }) {
  const items = [
    { key: "home", href: base, label: copy.nav.home, Icon: RxDashboard },
    { key: "list", href: `${base}/listahan`, label: copy.nav.list, Icon: HiOutlineArrowsRightLeft },
  ];
  return (
    <nav aria-label="Trackr" className={className}>
      {items.map(({ key, href, label, Icon }) => (
        <Link key={key} href={href} aria-current={view === key ? "page" : undefined}>
          <Icon size={18} aria-hidden />
          {label}
        </Link>
      ))}
    </nav>
  );
}

/** DM Serif has no peso sign, so the bars are drawn on its P. */
function HeroNumber({ amount }: { amount: number }) {
  const digits = Math.floor(amount).toLocaleString("en-PH");
  return (
    <strong
      className={s.number}
      style={{ "--len": digits.length + 1.3 } as React.CSSProperties}
    >
      <span className="sr-only">₱</span>
      <span aria-hidden className={s.peso}>
        P
      </span>
      {digits}
    </strong>
  );
}

function Home({ base }: { base: string }) {
  const { home, data } = useDemo();
  const { pwede, days } = home;
  const [lead, rest] = copy.underNumber(home);
  return (
    <div className={s.home}>
      <div className={s.stack}>
        <section className={s.hero}>
          <h1 className={s.label}>{copy.pwede.label}</h1>
          <div className={s.numberBox}>
            <HeroNumber amount={pwede.today} />
          </div>
          <p className={s.lead}>{lead}</p>
          <p className={s.rest}>{rest}</p>
        </section>
        <Days days={days} out={home.tone === "out"} />
      </div>
      <div className={s.side}>
        <details className={`${s.card} ${s.details}`}>
          <summary>{copy.math.open}</summary>
          <MathSteps pwede={pwede} styles={s} />
        </details>
        {/* On a laptop there is room to always show the math. */}
        <section className={`${s.card} ${s.solution}`}>
          <h2 className={s.h2}>{copy.math.open}</h2>
          <MathSteps pwede={pwede} styles={s} />
        </section>
        <section className={s.card}>
          <div className={s.cardTop}>
            <h2 className={s.h2}>{copy.list.recent}</h2>
            <Link href={`${base}/listahan`} className={s.link}>
              {copy.list.all}
            </Link>
          </div>
          <Entries entries={data.transactions.slice(0, 5)} />
        </section>
      </div>
    </div>
  );
}

/** One bar per day until payday: raised while there is money, sunken after. */
function Days({ days, out }: { days: HomeDay[]; out: boolean }) {
  const outAt = days.findIndex((d) => d.runsOut);
  const emptyFrom = out ? 0 : outAt;
  const end = days.length - 1;
  const runsOut = !out && outAt >= 0;
  const pin = runsOut ? outAt : end;
  const events = days.flatMap((day) =>
    [
      ...day.bills.map((b) => ({ name: b.title, amount: formatPeso(b.amount), kind: "bill" })),
      ...(day.runsOut ? [{ name: copy.route.outLong, amount: "", kind: "out" }] : []),
      ...(day.isPayday ? [{ name: copy.route.payday, amount: "", kind: "payday" }] : []),
    ].map((e) => ({ ...e, date: day.date })),
  );
  return (
    <section className={s.tray} aria-label={copy.route.calendar}>
      <div
        aria-hidden
        className={s.days}
        data-out={runsOut || undefined}
        style={{ "--at": (pin + 0.5) / days.length } as React.CSSProperties}
      >
        <p className={s.bubble}>
          {runsOut ? copy.route.outOn(days[pin].date) : copy.route.paydayOn(days[end].date)}
        </p>
        <ol className={s.track}>
          {days.map((day, i) => (
            <li
              key={day.date}
              data-empty={(emptyFrom >= 0 && i >= emptyFrom && i < end) || undefined}
              data-payday={day.isPayday || undefined}
            />
          ))}
        </ol>
        <ol className={s.numbers}>
          {days.map((day) => (
            <li key={day.date} data-today={day.isToday || undefined}>
              {(day.isToday || day.isPayday || day.runsOut || day.bills.length > 0) &&
                Number(day.date.slice(8))}
            </li>
          ))}
        </ol>
      </div>
      <ul className={s.events}>
        {events.map((e) => (
          <li key={`${e.date} ${e.name}`} data-kind={e.kind}>
            <span className={s.eventDate}>{formatShortDate(e.date)}</span>
            <span>{e.name}</span>
            <span className={s.eventAmount}>{e.amount}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Entries({ entries }: { entries: Transaction[] }) {
  const { data } = useDemo();
  return (
    <ul className={s.entries}>
      {entries.map((t) => (
        <li key={t.id}>
          <span aria-hidden className={s.icon}>
            {transactionIcon(t.category)}
          </span>
          <span className={s.entryText}>
            <span className={s.entryTitle}>{t.title}</span>
            <span className={s.entryMeta}>
              {[t.category, data.accounts.find((a) => a.id === t.accountId)?.name]
                .filter(Boolean)
                .join(" · ")}
            </span>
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
  const [search, setSearch] = useSearch();
  const groups = groupByDay(data.transactions, data.accounts, search);
  return (
    <div className={s.list}>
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
      {groups.length === 0 && <p className={s.card}>{copy.list.none}</p>}
      {groups.map((g) => (
        <section key={g.date} className={s.card}>
          <div className={s.cardTop}>
            <h2 className={s.h2}>{copy.day(g.date, today, addDays(today, -1))}</h2>
            <p className={s.daySpent}>{copy.list.spent(g.spent)}</p>
          </div>
          <Entries entries={g.entries} />
        </section>
      ))}
    </div>
  );
}
