import { daysUntil } from "@/lib/dates";
import { pesosPerDay, sumPesos } from "@/lib/money";
import {
  billsBefore,
  isPayday,
  periodEnd,
  type Bill,
  type DueBill,
  type PaySchedule,
} from "@/lib/schedule";
import type { Account, Transaction } from "@/lib/types";

export interface PwedePaInput {
  accounts: Account[];
  /** Accounts picked for spending. Credit cards are skipped even if picked. */
  spendingIds: string[];
  bills: Bill[];
  /** Savings that sit inside the spending accounts. */
  setAside: number;
  transactions: (Pick<Transaction, "amount" | "type" | "date" | "accountId"> & {
    billId?: string | null;
    billDue?: string | null;
  })[];
  schedule: PaySchedule;
  today: string;
}

export interface PwedePa {
  /** done-today: today's share is used up. short: bills and savings need more than there is. */
  status: "ok" | "done-today" | "empty" | "short";
  /** The big number: what can still be spent today. */
  today: number;
  /** Today's share before spending anything. */
  perDay: number;
  /** Each day's share from tomorrow. Null when today is the last day. */
  tomorrow: number | null;
  spentToday: number;
  overBy: number;
  shortBy: number;
  /** The math behind it: money - billsTotal - setAside = free. */
  money: number;
  bills: DueBill[];
  billsTotal: number;
  setAside: number;
  free: number;
  daysLeft: number;
  /** The next payday, or the day after the chosen date. */
  end: string;
  paydayToday: boolean;
}

export type PwedePaResult =
  | PwedePa
  | { status: "needs-setup"; reason: "accounts" | "date" };

/**
 * What can still be spent today. The day starts with an equal share of the free
 * money, and today's spending comes off that share peso for peso.
 */
export function pwedePa(input: PwedePaInput): PwedePaResult {
  const { schedule, today, setAside } = input;
  const spending = input.accounts.filter(
    (a) => a.type !== "credit" && input.spendingIds.includes(a.id),
  );
  if (spending.length === 0) return { status: "needs-setup", reason: "accounts" };
  const end = periodEnd(schedule, today);
  if (!end) return { status: "needs-setup", reason: "date" };

  const ids = new Set(spending.map((a) => a.id));
  // Paying a bill is not today's spending: its money was already kept aside.
  const spentToday = sumPesos(
    input.transactions
      .filter(
        (t) =>
          t.type === "expense" &&
          t.date === today &&
          !t.billId &&
          !t.billDue &&
          !!t.accountId &&
          ids.has(t.accountId),
      )
      .map((t) => t.amount),
  );

  const money = sumPesos(spending.map((a) => a.balance));
  const bills = billsBefore(input.bills, today, end);
  const billsTotal = sumPesos(bills.map((b) => b.amount));
  const free = sumPesos([money, -billsTotal, -setAside]);
  const daysLeft = daysUntil(end, today);

  // Balances already went down today, so add that back to get the morning's share.
  const perDay = pesosPerDay(
    Math.max(0, sumPesos([free, spentToday])),
    daysLeft,
  );
  const left = Math.max(
    0,
    Math.min(free, sumPesos([perDay, -spentToday])),
  );

  let status: PwedePa["status"] = "ok";
  if (free < 0) status = "short";
  else if (free === 0) status = "empty";
  else if (spentToday > 0 && spentToday >= perDay) status = "done-today";

  return {
    status,
    today: left,
    perDay,
    tomorrow:
      daysLeft > 1
        ? pesosPerDay(Math.max(0, sumPesos([free, -left])), daysLeft - 1)
        : null,
    spentToday,
    overBy: Math.max(0, sumPesos([spentToday, -perDay])),
    shortBy: Math.max(0, sumPesos([-free])),
    money,
    bills,
    billsTotal,
    setAside,
    free,
    daysLeft,
    end,
    paydayToday: isPayday(schedule, today),
  };
}
