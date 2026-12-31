import { words } from "@/lib/copy";
import { dateNear, todayISO } from "@/lib/dates";
import { formatPeso } from "@/lib/money";
import type { OpenLoan } from "@/lib/loans";

// Messages to copy or share. The app never sends anything by itself. None of
// these may threaten, shame, or pressure.

export const TONES = ["mahinhin", "normal", "birthday"] as const;
export type SingilTone = (typeof TONES)[number];

export function singilMessage(
  loan: Pick<OpenLoan, "person" | "left" | "paid" | "date">,
  tone: SingilTone,
  today: string = todayISO(),
): string {
  const { person, paid, date } = loan;
  const t = words().utang;
  const left = formatPeso(loan.left);
  return t.messages[tone](person, paid > 0 ? t.remaining(left) : left, dateNear(date, today));
}
