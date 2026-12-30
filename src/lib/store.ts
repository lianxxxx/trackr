import type { Row, Table } from "@/lib/rows";

/**
 * Where the money data lives. The app has two: the real database and the
 * made-up data of the demo. Every screen works with both. All of these throw
 * when they fail.
 */
export interface Store {
  list(table: Table): Promise<Row[]>;
  insert(table: Table, rows: Row[]): Promise<void>;
  update(table: Table, id: string, changes: Row): Promise<void>;
  remove(table: Table, ids: string[]): Promise<void>;
  loadSettings(): Promise<Row | null>;
  saveSettings(row: Row): Promise<void>;
}
