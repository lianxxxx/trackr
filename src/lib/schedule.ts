import {
  addDays,
  dayInMonth,
  monthKey,
  shiftMonth,
  weekdayOf,
} from "@/lib/dates";

/** When money comes in. "until" is for pay that is not fixed. */
export type PaySchedule =
  | { kind: "twice-monthly"; days: readonly [number, number] }
  | { kind: "monthly"; day: number }
  | { kind: "weekly"; weekday: number }
  | { kind: "until"; date: string };

/**
 * The first day today's money no longer has to cover: the next payday, or the
 * day after a chosen "until" date. On payday itself this is the payday after.
 * Null when the chosen date has passed.
 */
export function periodEnd(schedule: PaySchedule, today: string): string | null {
  switch (schedule.kind) {
    case "until":
      return schedule.date < today ? null : addDays(schedule.date, 1);
    case "weekly":
      return addDays(
        today,
        (schedule.weekday - weekdayOf(today) + 7) % 7 || 7,
      );
    default: {
      const days =
        schedule.kind === "monthly" ? [schedule.day] : schedule.days;
      const month = monthKey(today);
      return [month, shiftMonth(month, 1)]
        .flatMap((key) => days.map((day) => dayInMonth(key, day)))
        .filter((date) => date > today)
        .sort()[0];
    }
  }
}

export function isPayday(schedule: PaySchedule, today: string): boolean {
  return (
    schedule.kind !== "until" &&
    periodEnd(schedule, addDays(today, -1)) === today
  );
}

export interface Bill {
  id: string;
  title: string;
  amount: number;
  repeat: "weekly" | "monthly" | "yearly";
  /** The next unpaid due date. */
  dueDate: string;
  /** The day of the month it was set to, so the 31st survives February. */
  dueDay: number;
  /** Where it is usually paid from. */
  accountId?: string | null;
}

/** The due date after the current one. */
export function nextDue(
  bill: Pick<Bill, "repeat" | "dueDate" | "dueDay">,
): string {
  if (bill.repeat === "weekly") return addDays(bill.dueDate, 7);
  const months = bill.repeat === "monthly" ? 1 : 12;
  return dayInMonth(shiftMonth(monthKey(bill.dueDate), months), bill.dueDay);
}

/**
 * The due date once "Bayad na" is tapped. A bill missed many times is only asked
 * for once, so paying it catches up to today.
 */
export function dueAfterPaying(
  bill: Pick<Bill, "repeat" | "dueDate" | "dueDay">,
  today: string,
): string {
  let dueDate = nextDue(bill);
  while (dueDate < today) dueDate = nextDue({ ...bill, dueDate });
  return dueDate;
}

export interface DueBill {
  id: string;
  title: string;
  amount: number;
  date: string;
  overdue: boolean;
}

/**
 * Every bill payment due before `end`. A bill due on payday is left to the new
 * pay. A bill that was missed many times counts as overdue once.
 */
export function billsBefore(
  bills: Bill[],
  today: string,
  end: string,
): DueBill[] {
  const due: DueBill[] = [];
  for (const { id, title, amount, ...rest } of bills) {
    const add = (date: string) =>
      due.push({ id, title, amount, date, overdue: date < today });
    let { dueDate } = rest;
    if (dueDate < today) {
      add(dueDate);
      dueDate = dueAfterPaying(rest, today);
    }
    for (; dueDate < end; dueDate = nextDue({ ...rest, dueDate })) add(dueDate);
  }
  return due.sort((a, b) => a.date.localeCompare(b.date));
}
