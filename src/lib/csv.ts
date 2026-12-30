import type { OpenLoan } from "@/lib/loans";
import type { Bill } from "@/lib/schedule";
import type { Account, Transfer } from "@/lib/types";

type Cell = string | number | null;

function escapeCell(cell: Cell): string {
  if (typeof cell === "number") return String(cell);
  let text = cell ?? "";
  // A leading = + - @ would run as a formula when opened in Excel or Sheets.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(rows: Cell[][]): string {
  return rows.map((row) => row.map(escapeCell).join(",")).join("\r\n");
}

/** Bills, transfers, utang and utang payments in one table. */
export function planRows({
  bills,
  transfers,
  loans,
  accounts,
}: {
  bills: Bill[];
  transfers: Transfer[];
  loans: OpenLoan[];
  accounts: Account[];
}): Cell[][] {
  const name = (id?: string | null) =>
    accounts.find((a) => a.id === id)?.name ?? "";
  return [
    ["Kind", "Name", "Date", "Amount", "Fee", "Due", "Repeats", "From", "To", "Note"],
    ...bills.map((b): Cell[] => [
      "Bill", b.title, "", b.amount, "", b.dueDate, b.repeat, name(b.accountId), "", "",
    ]),
    ...transfers.map((t): Cell[] => [
      "Transfer", "", t.date, t.amount, t.fee, "", "", name(t.fromAccount), name(t.toAccount), t.note,
    ]),
    ...loans.flatMap((l): Cell[][] => {
      const lent = l.direction === "owed_to_me";
      const row = (kind: string, x: { date: string; amount: number; accountId: string | null }, out: boolean, due: string, note: string): Cell[] => [
        kind, l.person, x.date, x.amount, "", due, "",
        out ? name(x.accountId) : "", out ? "" : name(x.accountId), note,
      ];
      return [
        row(lent ? "Lent" : "Borrowed", l, lent, l.dueDate, l.note),
        ...l.payments.map((p) => row(lent ? "Paid back to me" : "I paid back", p, !lent, "", "")),
      ];
    }),
  ];
}

export function downloadCsv(filename: string, rows: Cell[][]) {
  // The BOM makes Excel read ₱ and ñ correctly.
  downloadFile(filename, `\uFEFF${toCsv(rows)}`, "text/csv");
}

export const downloadFile = (filename: string, text: string, type: string) =>
  downloadBlob(filename, new Blob([text], { type: `${type};charset=utf-8` }));

export function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
