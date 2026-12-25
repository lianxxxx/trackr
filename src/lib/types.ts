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
}

export type AccountType = "bank" | "ewallet" | "cash" | "credit";

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  balance: number;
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
