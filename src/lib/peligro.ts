import { addDays, daysUntil } from "@/lib/dates";
import { sumPesos } from "@/lib/money";
import { billsBefore, type Bill } from "@/lib/schedule";

const WINDOW_DAYS = 28;
/** Looks a bit further back for repeats, and to see if entries go on. */
const LOOK_BACK_DAYS = 35;
/**
 * A big item only fits in the daily pace when it comes back this soon. Groceries
 * once per payday are done for this stretch: the next pay covers the next trip.
 */
const HABIT_DAYS = 10;
const MIN_DAYS = 7;
const MIN_ENTRIES = 5;
const MIN_DAYS_WITH_ENTRIES = 4;
/** After a longer silence, entries before it say little about now. */
const MAX_GAP_DAYS = 7;
const DANGER_DAYS = 2;

interface Expense {
  date: string;
  amount: number;
  title: string;
  category: string;
  billId?: string | null;
  billDue?: string | null;
}

export interface PeligroInput {
  /** Money in the spending accounts right now. */
  money: number;
  setAside: number;
  bills: Bill[];
  /** Expenses only. Leave out credit cards, transfers and loans. */
  expenses: Expense[];
  today: string;
  /** The next payday: money has to last until the day before. */
  end: string;
}

interface Pace {
  /** Usual spending per day, without bills and one time big items. */
  pace: number;
  /** One time big items that were not counted, to show the user. */
  leftOut: number;
}

export type Peligro =
  | { status: "out" }
  | { status: "not-enough-data" }
  | ({ status: "safe"; runsOut: null; left: number } & Pace)
  | ({
      status: "watch" | "danger";
      runsOut: string;
      /** Days with no money before payday. */
      daysShort: number;
      /** Null when there is too little data, but the bills alone are too much. */
      pace: number | null;
      leftOut: number;
    });

const middle = (sorted: number[]) => sorted[Math.floor(sorted.length / 2)];

const isBill = (e: Expense) => !!e.billId || !!e.billDue || e.category === "Bills";

/**
 * True when a big item comes back soon: food or the same title again, or
 * anything alike for the third time. A phone and then shoes is not a habit.
 */
function isHabit(item: Expense, all: Expense[]): boolean {
  const name = (e: Expense) => e.title.trim().toLowerCase();
  const alike = all.filter(
    (e) =>
      e.date !== item.date &&
      e.category === item.category &&
      e.amount >= item.amount / 2 &&
      e.amount <= item.amount * 2,
  );
  const soon = alike.filter(
    (e) => Math.abs(daysUntil(e.date, item.date)) <= HABIT_DAYS,
  );
  return (
    soon.length > 0 &&
    (item.category === "Food" ||
      soon.some((e) => name(e) === name(item)) ||
      new Set(alike.map((e) => e.date)).size >= 2)
  );
}

/** The usual daily spending over the last 4 weeks, or null when unsure. */
function dailyPace(expenses: Expense[], today: string): Pace | null {
  // Today is not over yet, so it would make the pace look too low.
  const from = addDays(today, -WINDOW_DAYS);
  const everything = expenses.filter(
    (e) => e.date >= addDays(today, -LOOK_BACK_DAYS) && e.date <= today && !isBill(e),
  );
  const past = everything.filter((e) => e.date < today);
  let first = today;
  for (const date of [...new Set(past.map((e) => e.date))].sort().reverse()) {
    if (daysUntil(first, date) > MAX_GAP_DAYS) break;
    first = date;
  }
  if (first < from) first = from;
  const recent = past.filter((e) => e.date >= first);
  const daysWithEntries = new Set(recent.map((e) => e.date)).size;
  const days = daysUntil(today, first);
  if (
    days < MIN_DAYS ||
    daysWithEntries < MIN_DAYS_WITH_ENTRIES ||
    recent.length < MIN_ENTRIES
  ) {
    return null;
  }

  // A one time big item is far above the usual entry, a big part of the total,
  // and not a habit: weekly groceries are big too, but they come back.
  const usual = middle(recent.map((e) => e.amount).sort((a, b) => a - b));
  const total = sumPesos(recent.map((e) => e.amount));
  const isOneTime = (e: Expense) =>
    e.amount > usual * 5 &&
    e.amount > total * 0.2 &&
    !isHabit(e, everything);
  const leftOut = sumPesos(recent.filter(isOneTime).map((e) => e.amount));
  const everyday = sumPesos([total, -leftOut]);
  return { pace: sumPesos([everyday / days]), leftOut };
}

/** The day the money runs out at the usual pace, walked one day at a time. */
export function peligro(input: PeligroInput): Peligro {
  const { bills, expenses, today, end } = input;
  let left = sumPesos([input.money, -input.setAside]);
  if (left <= 0) return { status: "out" };
  const usual = dailyPace(expenses, today);
  const pace = usual?.pace ?? 0;

  const due = billsBefore(bills, today, end);
  const spentToday = sumPesos(
    expenses.filter((e) => e.date === today && !isBill(e)).map((e) => e.amount),
  );
  for (let day = today; day < end; day = addDays(day, 1)) {
    const spend = day === today ? Math.max(0, pace - spentToday) : pace;
    const billsToday = due
      .filter((b) => b.date === day || (day === today && b.overdue))
      .map((b) => -b.amount);
    left = sumPesos([left, -spend, ...billsToday]);
    const lastDay = addDays(day, 1) === end;
    if (left < 0 || (left === 0 && !lastDay)) {
      return {
        status: daysUntil(day, today) <= DANGER_DAYS ? "danger" : "watch",
        runsOut: day,
        daysShort: daysUntil(end, day) - 1,
        pace: usual?.pace ?? null,
        leftOut: usual?.leftOut ?? 0,
      };
    }
  }
  if (!usual) return { status: "not-enough-data" };
  return { status: "safe", runsOut: null, left, ...usual };
}
