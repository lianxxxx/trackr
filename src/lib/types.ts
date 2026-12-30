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

export interface Toast {
  id: string;
  type: "success" | "error";
  message: string;
}
