import type { PaySchedule } from "@/lib/schedule";

export type TransactionType = "income" | "expense";

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: string;
  note: string;
  accountId?: string | null;
  /** Set when this paid a bill. */
  billId?: string | null;
  /** The due date this paid. It stays when the bill itself is deleted. */
  billDue?: string | null;
  /** Set when this is the fee of a transfer. */
  transferId?: string | null;
}

export type AccountType = "bank" | "ewallet" | "cash" | "credit";

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  balance: number;
  /** Counts in "Pwede pa". Credit cards never do, whatever this says. */
  forSpending?: boolean;
}

export interface MoneySettings {
  schedule: PaySchedule;
  /** Savings that sit inside the spending accounts. */
  setAside: number;
}

export interface Goal {
  id: string;
  title: string;
  category: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string;
}

/** Money moved between two of your own accounts. Only the fee is spending. */
export interface Transfer {
  id: string;
  /** Null once that account is deleted. */
  fromAccount: string | null;
  toAccount: string | null;
  amount: number;
  fee: number;
  date: string;
  note: string;
}

/** Money lent or borrowed. Never income or spending. */
export interface Loan {
  id: string;
  person: string;
  direction: "owed_to_me" | "i_owe";
  amount: number;
  date: string;
  /** Empty when there is none. */
  dueDate: string;
  note: string;
  /** Null when it is only a reminder and moved no balance. */
  accountId: string | null;
}

export interface LoanPayment {
  id: string;
  loanId: string;
  amount: number;
  date: string;
  accountId: string | null;
}

export interface Toast {
  id: string;
  type: "success" | "error";
  message: string;
}
