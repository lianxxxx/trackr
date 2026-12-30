import type { Bill, PaySchedule } from "@/lib/schedule";
import type {
  Account,
  Goal,
  Loan,
  LoanPayment,
  MoneySettings,
  Transaction,
  Transfer,
} from "@/lib/types";

// Turns database rows into what the app uses, and back. The only place that
// knows the column names.

export type Row = Record<string, unknown>;
export type Table =
  | "transactions"
  | "accounts"
  | "goals"
  | "bills"
  | "transfers"
  | "loans"
  | "loan_payments";

interface Mapper<T> {
  fromRow: (row: Row) => T;
  /** Leaves out what was not given, so an edit only changes that. */
  toRow: (item: Partial<T>) => Row;
}

const day = (value: unknown) => String(value ?? "").slice(0, 10);
const idOrNull = (value: unknown) => (value as string | null) ?? null;

const defined = (row: Row): Row =>
  Object.fromEntries(Object.entries(row).filter(([, v]) => v !== undefined));

const transactions: Mapper<Transaction> = {
  fromRow: (row) => ({
    id: String(row.id),
    title: String(row.title),
    amount: Number(row.amount),
    type: row.type as Transaction["type"],
    category: String(row.category),
    date: day(row.date),
    note: String(row.note ?? ""),
    accountId: idOrNull(row.account_id),
    billId: idOrNull(row.bill_id),
    billDue: row.bill_due ? day(row.bill_due) : null,
    transferId: idOrNull(row.transfer_id),
  }),
  // The links to bills and transfers are set by the database.
  toRow: ({ id, title, amount, type, category, date, note, accountId }) =>
    defined({ id, title, amount, type, category, date, note, account_id: accountId }),
};

const accounts: Mapper<Account> = {
  fromRow: (row) => ({
    id: String(row.id),
    name: String(row.name),
    type: row.type as Account["type"],
    balance: Number(row.balance),
    forSpending: row.for_spending !== false,
  }),
  toRow: ({ id, name, type, balance, forSpending }) =>
    defined({ id, name, type, balance, for_spending: forSpending }),
};

const goals: Mapper<Goal> = {
  fromRow: (row) => ({
    id: String(row.id),
    title: String(row.title),
    category: String(row.category),
    targetAmount: Number(row.target_amount),
    currentAmount: Number(row.current_amount),
    deadline: day(row.deadline),
  }),
  toRow: ({ id, title, category, targetAmount, currentAmount, deadline }) =>
    defined({
      id,
      title,
      category,
      target_amount: targetAmount,
      current_amount: currentAmount,
      deadline,
    }),
};

const bills: Mapper<Bill> = {
  fromRow: (row) => ({
    id: String(row.id),
    title: String(row.title),
    amount: Number(row.amount),
    repeat: row.repeat as Bill["repeat"],
    dueDate: day(row.due_date),
    dueDay: Number(row.due_day),
    accountId: idOrNull(row.account_id),
  }),
  toRow: ({ id, title, amount, repeat, dueDate, dueDay, accountId }) =>
    defined({
      id,
      title,
      amount,
      repeat,
      due_date: dueDate,
      due_day: dueDay,
      account_id: accountId,
    }),
};

const transfers: Mapper<Transfer> = {
  fromRow: (row) => ({
    id: String(row.id),
    fromAccount: idOrNull(row.from_account),
    toAccount: idOrNull(row.to_account),
    amount: Number(row.amount),
    fee: Number(row.fee),
    date: day(row.date),
    note: String(row.note ?? ""),
  }),
  toRow: ({ id, fromAccount, toAccount, amount, fee, date, note }) =>
    defined({
      id,
      from_account: fromAccount,
      to_account: toAccount,
      amount,
      fee,
      date,
      note,
    }),
};

const loans: Mapper<Loan> = {
  fromRow: (row) => ({
    id: String(row.id),
    person: String(row.person),
    direction: row.direction as Loan["direction"],
    amount: Number(row.amount),
    date: day(row.date),
    dueDate: day(row.due_date),
    note: String(row.note ?? ""),
    accountId: idOrNull(row.account_id),
  }),
  toRow: ({ id, person, direction, amount, date, dueDate, note, accountId }) =>
    defined({
      id,
      person,
      direction,
      amount,
      date,
      due_date: dueDate === "" ? null : dueDate,
      note,
      account_id: accountId,
    }),
};

const loan_payments: Mapper<LoanPayment> = {
  fromRow: (row) => ({
    id: String(row.id),
    loanId: String(row.loan_id),
    amount: Number(row.amount),
    date: day(row.date),
    accountId: idOrNull(row.account_id),
  }),
  toRow: ({ id, loanId, amount, date, accountId }) =>
    defined({ id, loan_id: loanId, amount, date, account_id: accountId }),
};

export const rows = {
  transactions,
  accounts,
  goals,
  bills,
  transfers,
  loans,
  loan_payments,
};

function scheduleFrom(row: Row): PaySchedule {
  switch (row.pay_kind) {
    case "twice-monthly":
      return {
        kind: "twice-monthly",
        days: [Number(row.pay_day_1), Number(row.pay_day_2)],
      };
    case "monthly":
      return { kind: "monthly", day: Number(row.pay_day_1) };
    case "weekly":
      return { kind: "weekly", weekday: Number(row.pay_weekday) };
    default:
      return { kind: "until", date: day(row.until_date) };
  }
}

export const settings = {
  fromRow: (row: Row): MoneySettings => ({
    schedule: scheduleFrom(row),
    setAside: Number(row.set_aside),
  }),
  toRow: ({ schedule: s, setAside }: MoneySettings): Row => ({
    pay_kind: s.kind,
    pay_day_1:
      s.kind === "monthly" ? s.day : s.kind === "twice-monthly" ? s.days[0] : null,
    pay_day_2: s.kind === "twice-monthly" ? s.days[1] : null,
    pay_weekday: s.kind === "weekly" ? s.weekday : null,
    until_date: s.kind === "until" ? s.date : null,
    set_aside: setAside,
  }),
};
