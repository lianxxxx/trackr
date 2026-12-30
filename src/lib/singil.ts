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
  const money = `${paid > 0 ? "remaining " : ""}${formatPeso(loan.left)}`;
  const since = dateNear(date, today);
  switch (tone) {
    case "mahinhin":
      return `Hi ${person}, how are you? Sorry to bother you. When you can, could you pay back the ${money} from ${since}? No pressure, thank you!`;
    case "normal":
      return `Hi ${person}! Just a reminder about the ${money} from ${since}. When do you think you can pay it back? Thanks!`;
    case "birthday":
      return `Hey ${person}, happy birthday! Not yet? Then it's an early one. It reminded me of the ${money} from ${since}. You can pay it back once we have cake money. 😄`;
  }
}
