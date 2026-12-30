// Dates in the database are plain "YYYY-MM-DD" strings with no time zone.
// Never pass them to `new Date(string)`: that reads them as UTC and can shift
// the day. Use these helpers instead.

export const APP_TIME_ZONE = "Asia/Manila";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Today as YYYY-MM-DD in Philippine time, wherever the device is. */
export function todayISO(
  now: Date = new Date(),
  timeZone: string = APP_TIME_ZONE,
): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function toUTC(iso: string): number {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

export function isValidISODate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const time = toUTC(iso);
  return (
    !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === iso
  );
}

// Made once, because making one is slow.
const fullDate = new Intl.DateTimeFormat("en-PH", {
  timeZone: "UTC",
  month: "short",
  day: "numeric",
  year: "numeric",
});

/** "2026-12-25" becomes "Dec 25, 2026". */
export function formatDate(iso: string): string {
  if (!iso || !isValidISODate(iso.slice(0, 10))) return "No date";
  return fullDate.format(toUTC(iso));
}

/** Whole days from today to the date. 0 is today, negative is in the past. */
export function daysUntil(iso: string, today: string = todayISO()): number {
  return Math.round((toUTC(iso) - toUTC(today)) / DAY_MS);
}

/** "2026-12-25" becomes "Dec 25", for dates that are close. */
export function formatShortDate(iso: string): string {
  return formatDate(iso).replace(/, \d{4}$/, "");
}

/** Moves a date by whole days: "2026-12-31" plus 1 is "2027-01-01". */
export function addDays(iso: string, by: number): string {
  return new Date(toUTC(iso) + by * DAY_MS).toISOString().slice(0, 10);
}

/** A day in a "YYYY-MM" month. The 31st of a 30 day month is its last day. */
export function dayInMonth(key: string, day: number): string {
  const [y, m] = key.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${key}-${String(Math.min(day, last)).padStart(2, "0")}`;
}

/** 0 is Sunday, 6 is Saturday. */
export function weekdayOf(iso: string): number {
  return new Date(toUTC(iso)).getUTCDay();
}

/** "2026-12-25" becomes "2026-12". */
export function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

/** Moves a "YYYY-MM" key by a number of months. */
export function shiftMonth(key: string, by: number): string {
  const [y, m] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
}

/** "2026-12" becomes "Dec", or "Dec 2026" with the year. */
export function monthLabel(key: string, withYear = false): string {
  return new Date(toUTC(`${key}-01`)).toLocaleDateString("en-PH", {
    timeZone: "UTC",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
  });
}

/** Timestamps (created_at) do have a time zone, so they format normally. */
export function formatDateTime(value: string | number): string {
  return new Date(value).toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

/** "Jan 4", or with the year when it is not this year. */
export const dateNear = (date: string, today: string) =>
  date.slice(0, 4) === today.slice(0, 4) ? formatShortDate(date) : formatDate(date);
