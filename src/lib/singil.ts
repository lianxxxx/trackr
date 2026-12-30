import { formatShortDate } from "@/lib/dates";
import { formatPeso } from "@/lib/money";
import type { OpenLoan } from "@/lib/loans";

// Messages to copy or share. The app never sends anything by itself. None of
// these may threaten, shame, or pressure.

export const TONES = ["mahinhin", "normal", "birthday"] as const;
export type SingilTone = (typeof TONES)[number];

export function singilMessage(
  loan: Pick<OpenLoan, "person" | "left" | "paid" | "date">,
  tone: SingilTone,
): string {
  const { person, paid, date } = loan;
  const money = `${paid > 0 ? "natitirang " : ""}${formatPeso(loan.left)}`;
  const since = formatShortDate(date);
  switch (tone) {
    case "mahinhin":
      return `Hi ${person}, kumusta? Pasensya na sa abala. Kapag kaya mo na, baka pwede nang maibalik ang ${money} mula noong ${since}. Walang pressure, salamat!`;
    case "normal":
      return `Hi ${person}! Paalala lang sa ${money} mula noong ${since}. Kailan mo kaya maibabalik? Salamat!`;
    case "birthday":
      return `Uy ${person}, birthday mo pala! Hindi pa? Sige, advance na lang. Naalala ko tuloy ang ${money} mula noong ${since}. Pwede mo nang ibalik kapag may pang-cake na tayo. 😄`;
  }
}
