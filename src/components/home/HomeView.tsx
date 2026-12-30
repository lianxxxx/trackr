"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useState } from "react";
import { TbWallet } from "react-icons/tb";
import PayBillModal from "@/components/bills/PayBillModal";
import StatsCards from "@/components/dashboard/StatsCards";
import EntryRow from "@/components/home/EntryRow";
import KayaBa from "@/components/home/KayaBa";
import { MoneySetupCard, MoneySetupModal } from "@/components/home/MoneySetup";
import ErrorFallback from "@/components/ui/ErrorFallback";
import PageHeader from "@/components/ui/PageHeader";
import { useAuth } from "@/context/AuthContext";
import { useAppHref } from "@/context/StoreContext";
import { useHome } from "@/hooks/useHome";
import { copy } from "@/lib/copy";
import { daysUntil, formatShortDate } from "@/lib/dates";
import { SOON_DAYS, type HomeDay } from "@/lib/home";
import { formatPeso } from "@/lib/money";
import type { PwedePa } from "@/lib/pwedePa";
import type { Bill, DueBill } from "@/lib/schedule";
import { card } from "@/lib/styles";
import s from "./money.module.css";

const ChartSkeleton = () => <div className={`${card} h-90 animate-pulse`} />;
// Without signal a chart that was never opened can't load. The rest still works.
const noChart = () => ({ default: () => null });

// Charts are heavy, so they load after the numbers.
const IncomeExpenseChart = dynamic(
  () => import("@/components/dashboard/IncomeExpenseChart").catch(noChart),
  { ssr: false, loading: ChartSkeleton },
);
const SpendingBreakdown = dynamic(
  () => import("@/components/dashboard/SpendingBreakdown").catch(noChart),
  { ssr: false, loading: ChartSkeleton },
);

export default function HomeView() {
  const { home, today, failed, retry, accounts, transactions, bills, settings } = useHome();
  const { displayName } = useAuth();
  const to = useAppHref();
  const [editing, setEditing] = useState(false);
  const [paying, setPaying] = useState<Bill | null>(null);

  if (failed) return <ErrorFallback title="Couldn't load your money" onRetry={retry} />;
  if (!home) return <HomeSkeleton />;
  if (home.setup) {
    return <MoneySetupCard reason={home.setup} settings={settings} accounts={accounts} />;
  }

  const { pwede, peligro, days, until, nextBills } = home;
  const [lead, rest] = copy.underNumber(home);
  const paid = transactions.some((t) => t.type === "income" && t.date === today);
  const steps = (
    <>
      <MathSteps pwede={pwede} until={until} />
      {"leftOut" in peligro && peligro.leftOut > 0 && (
        <p className="mt-3 text-sm text-soft">{copy.leftOut(peligro.leftOut)}</p>
      )}
      <button type="button" className={s.link} onClick={() => setEditing(true)}>
        {copy.setup.editLink}
      </button>
    </>
  );

  return (
    <div className={s.home} data-tone={home.tone}>
      <PageHeader
        title={`Welcome back, ${displayName}!`}
        description="Here's where your money went."
      />
      <div className={s.top3}>
        <section lang="fil" className={s.hero}>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-sm">{copy.pwede.label}</h2>
            <span
              aria-hidden
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/20"
            >
              <TbWallet size={18} />
            </span>
          </div>
          <strong className={s.number}>{formatPeso(Math.floor(pwede.today))}</strong>
          <p className={s.lead}>{lead}</p>
          <p className={s.rest}>{rest}</p>
          {pwede.paydayToday && !paid && <p className={s.notice}>{copy.paydayToday}</p>}
        </section>
        <StatsCards transactions={transactions} today={today} />
      </div>
      <div lang="fil" className={s.pair}>
        <div className={s.side}>
          <Days
            days={days}
            until={until}
            nextBills={nextBills}
            out={home.tone === "out"}
            today={today}
            onPay={(id) => setPaying(bills.find((b) => b.id === id) ?? null)}
          />
          <KayaBa pwede={pwede} accounts={accounts} transactions={transactions} today={today} until={until} />
        </div>
        <div className={s.side}>
          <details className={`${s.card} ${s.details}`}>
            <summary>{copy.math.open}</summary>
            {steps}
          </details>
          {/* On a laptop there is room to always show the math. */}
          <section className={`${s.card} ${s.solution}`}>
            <h2 className={s.h2}>{copy.math.open}</h2>
            {steps}
          </section>
        </div>
      </div>
      <div className={s.pair}>
        <IncomeExpenseChart transactions={transactions} />
        <SpendingBreakdown transactions={transactions} />
      </div>
      <section lang="fil" className={s.card}>
        <div className={s.cardTop}>
          <h2 className={s.h2}>{copy.list.recent}</h2>
          {transactions.length > 0 && (
            <Link href={to("/transactions")} className={s.link}>
              {copy.list.all}
            </Link>
          )}
        </div>
        {transactions.length === 0 ? (
          <p className="mt-1 text-soft">{copy.list.empty}</p>
        ) : (
          <ul className={s.entries}>
            {transactions.slice(0, 5).map((t) => (
              <EntryRow
                key={t.id}
                entry={t}
                account={accounts.find((a) => a.id === t.accountId)?.name}
              />
            ))}
          </ul>
        )}
      </section>
      {paying && (
        <PayBillModal bill={paying} accounts={accounts} onClose={() => setPaying(null)} />
      )}
      {editing && (
        <MoneySetupModal
          settings={settings}
          accounts={accounts}
          onClose={() => setEditing(false)}
        />
      )}
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div role="status" className={`${s.home} animate-pulse`}>
      <span className="sr-only">Loading</span>
      <div className="h-10 w-64 max-w-full rounded-xl bg-well" />
      <div className="h-44 rounded-2xl bg-well" />
      <div className="h-80 rounded-2xl bg-well" />
    </div>
  );
}

function MathSteps({ pwede, until }: { pwede: PwedePa; until: string | null }) {
  const total = copy.math.total(pwede);
  return (
    <dl className={s.math}>
      {copy.math.lines(pwede, until).map((line) => (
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

/** One bar per day until payday: blue while there is money, empty after. */
function Days({
  days,
  until,
  nextBills,
  out,
  today,
  onPay,
}: {
  days: HomeDay[];
  until: string | null;
  nextBills: DueBill[];
  out: boolean;
  today: string;
  onPay: (billId: string) => void;
}) {
  const outAt = days.findIndex((d) => d.runsOut);
  const emptyFrom = out ? 0 : outAt;
  const end = days.length - 1;
  const runsOut = !out && outAt >= 0;
  const pin = runsOut ? outAt : end;
  const nextDays = nextBills.map((bill) => ({
    date: bill.date,
    bills: [bill],
    runsOut: false,
    isPayday: false,
  }));
  const unpaid = [...days, ...nextDays].flatMap((d) => d.bills);
  const events = [...days, ...nextDays].flatMap((day) =>
    [
      ...day.bills.map((b) => ({
        name: b.title,
        amount: formatPeso(b.amount),
        kind: "bill",
        // Only the first unpaid one, once it is close.
        pay:
          (b.overdue || daysUntil(b.date, today) <= SOON_DAYS) &&
          unpaid.find((other) => other.id === b.id) === b
            ? b.id
            : null,
        late: b.overdue ? copy.due(b.date, today) : null,
      })),
      ...(day.runsOut ? [{ name: copy.route.outLong, amount: "", kind: "out", pay: null, late: null }] : []),
      ...(day.isPayday ? [{ name: copy.route.payday, amount: "", kind: "payday", pay: null, late: null }] : []),
    ].map((e) => ({ ...e, date: day.date })),
  );
  return (
    <section className={s.card} aria-label={copy.route.calendar(until)}>
      <div
        aria-hidden
        className={s.days}
        data-out={runsOut || undefined}
        style={{ "--at": (pin + 0.5) / days.length } as React.CSSProperties}
      >
        <p className={s.bubble}>
          {runsOut
            ? copy.route.outOn(days[pin].date)
            : until
              ? copy.route.until(until)
              : copy.route.paydayOn(days[end].date)}
        </p>
        <ol className={s.track}>
          {days.map((day, i) => (
            <li
              key={day.date}
              data-empty={(emptyFrom >= 0 && i >= emptyFrom && !day.isPayday) || undefined}
              data-payday={day.isPayday || undefined}
            />
          ))}
        </ol>
        <ol className={s.numbers}>
          {days.map((day) => (
            <li key={day.date} data-today={day.isToday || undefined}>
              {(day.isToday || day.date === days[end].date || day.runsOut || day.bills.length > 0) &&
                Number(day.date.slice(8))}
            </li>
          ))}
        </ol>
      </div>
      <ul className={s.events}>
        {events.map((e, i) => (
          <li key={`${e.date} ${e.name} ${i}`} data-kind={e.kind}>
            <span className={s.eventDate} data-late={e.late ? true : undefined}>
              {e.late ?? formatShortDate(e.date)}
            </span>
            <span className="min-w-0 wrap-anywhere">{e.name}</span>
            <span className={s.eventAmount}>{e.amount}</span>
            {e.pay && (
              <button
                type="button"
                className={s.pay}
                aria-label={copy.bills.payTitle(e.name)}
                onClick={() => onPay(e.pay!)}
              >
                {copy.bills.paid}
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
