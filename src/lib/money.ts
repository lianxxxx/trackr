export const MAX_AMOUNT = 999_999_999.99;

/** Shares money over days in whole centavos, rounded down so it never runs over. */
export function pesosPerDay(amount: number, days: number): number {
  return Math.floor(Math.round(amount * 100) / days) / 100;
}

/** Adds pesos without floating point leftovers (0.1 + 0.2 is 0.3). */
export function sumPesos(values: number[]): number {
  return values.reduce((sum, v) => sum + Math.round(v * 100), 0) / 100;
}

// Making a formatter is slow, and long lists format thousands of amounts.
const [whole, centavos] = [0, 2].map(
  (digits) =>
    new Intl.NumberFormat("en-PH", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }),
);

/** 1234.5 becomes "₱1,234.50", 1234 becomes "₱1,234", -5 becomes "-₱5". */
export function formatPeso(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  const format = Number.isInteger(rounded) ? whole : centavos;
  return `${rounded < 0 ? "-" : ""}₱${format.format(Math.abs(rounded))}`;
}

const short = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});

/** Short form for chart axes: "₱250", "₱1.5k", "₱2M". */
export function formatPesoShort(value: number): string {
  const text = short.format(Math.abs(value)).replace("K", "k");
  return `${value < 0 ? "-" : ""}₱${text}`;
}

/** Keeps only what can be part of an amount: digits, one dot, 2 decimals. */
export function cleanAmount(input: string, allowNegative = false): string {
  const negative = allowNegative && input.trim().startsWith("-");
  const [whole, ...rest] = input.replace(/[^0-9.]/g, "").split(".");
  const intPart = whole.replace(/^0+(?=\d)/, "");
  const decimals = rest.length > 0 ? `.${rest.join("").slice(0, 2)}` : "";
  return `${negative ? "-" : ""}${intPart}${decimals}`;
}

/** Adds commas while typing and keeps a trailing dot: "1234." is "1,234.". */
export function displayAmount(raw: string): string {
  const negative = raw.startsWith("-");
  const [whole, decimals] = raw.replace("-", "").split(".");
  const intPart = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${negative ? "-" : ""}${intPart}${decimals !== undefined ? `.${decimals}` : ""}`;
}
