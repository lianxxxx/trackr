import { addDays } from "@/lib/dates";
import { formatPeso } from "@/lib/money";
import type { Bill } from "@/lib/schedule";

// Makes a calendar file (.ics) that any phone can open. Bills repeat in it, so
// the phone itself does the reminding.

const plain = (date: string) => date.replaceAll("-", "");
const escape = (text: string) =>
  text.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");

/** The 31st means the last day in shorter months, the same as in the app. */
function rule({ repeat, dueDate, dueDay }: Bill): string {
  if (repeat === "weekly") return "FREQ=WEEKLY";
  const days = Array.from({ length: Math.max(0, dueDay - 27) }, (_, i) => 28 + i);
  const last = dueDay > 28 ? `;BYMONTHDAY=${days.join(",")};BYSETPOS=-1` : "";
  if (repeat === "monthly") return `FREQ=MONTHLY${last || `;BYMONTHDAY=${dueDay}`}`;
  return `FREQ=YEARLY;BYMONTH=${Number(dueDate.slice(5, 7))}${last || `;BYMONTHDAY=${dueDay}`}`;
}

/** Calendar lines can be 75 bytes at most. Longer ones go on after a space. */
function fold(line: string): string {
  const size = (text: string) => new TextEncoder().encode(text).length;
  const parts: string[] = [""];
  for (const letter of line) {
    if (size(parts[parts.length - 1] + letter) > 74) parts.push("");
    parts[parts.length - 1] += letter;
  }
  return parts.join("\r\n ");
}

export function billsCalendar(bills: Bill[], now: Date = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, "");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Trackr//Bills//EN",
    ...bills.flatMap((bill) => [
      "BEGIN:VEVENT",
      // The same bill keeps its id, so adding the file again updates it.
      `UID:${bill.id}@trackr`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${plain(bill.dueDate)}`,
      `DTEND;VALUE=DATE:${plain(addDays(bill.dueDate, 1))}`,
      `RRULE:${rule(bill)}`,
      `SUMMARY:${escape(`${bill.title} (${formatPeso(bill.amount)})`)}`,
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escape(bill.title)}`,
      // 9 in the morning, the day before.
      "TRIGGER:-PT15H",
      "END:VALARM",
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
  ]
    .map((line) => `${fold(line)}\r\n`)
    .join("");
}
