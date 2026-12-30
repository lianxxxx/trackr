import { addDays } from "@/lib/dates";
import { formatPeso } from "@/lib/money";
import { peligro, type Peligro } from "@/lib/peligro";
import { pwedePa, type PwedePa } from "@/lib/pwedePa";
import { billsBefore, type Bill, type DueBill } from "@/lib/schedule";
import type { Account, MoneySettings, Transaction } from "@/lib/types";

/** A bill this close gets a "Mark paid" button on the home screen. */
export const SOON_DAYS = 3;

/** How worried the screen should look. It always comes with words too. */
export type Tone = "safe" | "watch" | "danger" | "out";

export interface HomeDay {
  date: string;
  isToday: boolean;
  isPayday: boolean;
  runsOut: boolean;
  bills: DueBill[];
}

export interface HomeData {
  accounts: Account[];
  transactions: Transaction[];
  bills: Bill[];
  settings: MoneySettings | null;
  today: string;
}

/** What is still missing: a payday, an account, or a new "until" date. */
export type Setup = { setup: "payday" | "accounts" | "date" };

export interface Home {
  setup?: undefined;
  pwede: PwedePa;
  peligro: Peligro;
  tone: Tone;
  /** The last day the money must cover, when there is no fixed payday. */
  until: string | null;
  /** Bills due very soon that the next pay will cover. Not in the math. */
  nextBills: DueBill[];
  /** Today up to and including payday, or up to the "until" date. */
  days: HomeDay[];
}

/** Everything the home screen shows, from the same data and the same math. */
export function homeFrom(data: HomeData): Home | Setup {
  const { accounts, today, settings } = data;
  if (!settings) return { setup: "payday" };
  const pwede = pwedePa({
    ...data,
    ...settings,
    spendingIds: accounts.filter((a) => a.forSpending !== false).map((a) => a.id),
  });
  if (pwede.status === "needs-setup") return { setup: pwede.reason };
  const credit = new Set(
    accounts.filter((a) => a.type === "credit").map((a) => a.id),
  );
  const danger = peligro({
    money: pwede.money,
    setAside: settings.setAside,
    bills: data.bills,
    expenses: data.transactions.filter(
      (t) => t.type === "expense" && !credit.has(t.accountId ?? ""),
    ),
    today,
    end: pwede.end,
  });

  let tone: Tone = "safe";
  if (pwede.status === "short" || pwede.status === "empty" || danger.status === "out") {
    tone = "out";
  } else if (danger.status === "watch" || danger.status === "danger") {
    tone = danger.status;
  }

  const until = settings.schedule.kind === "until" ? settings.schedule.date : null;
  const runsOut = "runsOut" in danger ? danger.runsOut : null;
  const days = Array.from({ length: pwede.daysLeft + (until ? 0 : 1) }, (_, i) => {
    const date = addDays(today, i);
    return {
      date,
      isToday: i === 0,
      isPayday: date === pwede.end,
      runsOut: date === runsOut,
      // An overdue bill is still waiting to be paid today.
      bills: pwede.bills.filter(
        (b) => b.date === date || (i === 0 && b.overdue),
      ),
    };
  });
  const nextBills = billsBefore(data.bills, today, addDays(today, SOON_DAYS + 1)).filter(
    (b) => b.date >= pwede.end,
  );
  return { pwede, peligro: danger, tone, until, nextBills, days };
}

/** Entries that match the search, newest day first. */
export function findEntries(
  entries: Transaction[],
  accounts: Account[],
  search = "",
): Transaction[] {
  const names = new Map(accounts.map((a) => [a.id, a.name]));
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (t: Transaction) => {
    const account = names.get(t.accountId ?? "") ?? "";
    const text =
      `${t.title} ${t.category} ${account} ${t.note} ${t.amount} ${formatPeso(t.amount)}`.toLowerCase();
    return words.every((w) => text.includes(w));
  };
  // Entries of the same day keep their order.
  return (words.length > 0 ? entries.filter(matches) : [...entries]).sort((a, b) =>
    b.date.localeCompare(a.date),
  );
}
