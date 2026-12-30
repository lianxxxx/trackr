import type { Row, Table } from "@/lib/rows";

export interface BillPayment {
  id: string;
  billId: string;
  /** The due date on the screen. It is what stops a second payment. */
  due: string;
  amount: number;
  date: string;
  accountId: string | null;
}

/**
 * Where the money data lives. The app has two: the real database and the
 * made-up data of the demo. Every screen works with both. All of these throw
 * when they fail.
 */
export interface Store {
  /** False when the bill was already paid for that due date. */
  payBill(payment: BillPayment): Promise<boolean>;
  list(table: Table): Promise<Row[]>;
  insert(table: Table, rows: Row[]): Promise<void>;
  update(table: Table, id: string, changes: Row): Promise<void>;
  remove(table: Table, ids: string[]): Promise<void>;
  loadSettings(): Promise<Row | null>;
  saveSettings(row: Row): Promise<void>;
}
