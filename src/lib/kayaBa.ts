import { pesosPerDay, sumPesos } from "@/lib/money";
import type { PwedePa } from "@/lib/pwedePa";

export type KayaBa =
  /** Fits in what is left today, so the other days do not change. */
  | { answer: "today"; leftToday: number }
  /** Fits, with this much per day from tomorrow. Tight is under half of the plan. */
  | { answer: "yes" | "tight"; perDay: number }
  | { answer: "no"; missing: number };

/** Can this be bought before payday? Null when the price is not a real price. */
export function kayaBa(
  price: number,
  now: Pick<PwedePa, "free" | "today" | "tomorrow" | "daysLeft">,
): KayaBa | null {
  if (!Number.isFinite(price) || price <= 0) return null;
  const after = sumPesos([now.free, -price]);
  if (after < 0) return { answer: "no", missing: -after };
  if (price <= now.today) {
    return { answer: "today", leftToday: sumPesos([now.today, -price]) };
  }
  const perDay = pesosPerDay(after, Math.max(1, now.daysLeft - 1));
  const tight = perDay === 0 || perDay < (now.tomorrow ?? 0) / 2;
  return { answer: tight ? "tight" : "yes", perDay };
}
