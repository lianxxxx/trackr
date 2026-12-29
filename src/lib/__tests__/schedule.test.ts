import { describe, expect, it } from "vitest";
import { addDays, dayInMonth } from "@/lib/dates";
import { billsBefore, dueAfterPaying, nextDue, periodEnd, type Bill } from "@/lib/schedule";

const kinsenas = { kind: "twice-monthly", days: [15, 30] } as const;

describe("date helpers", () => {
  it("adds days across months, years and leap days", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2027-02-28", 1)).toBe("2027-03-01");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
  });

  it("moves a day the month does not have to its last day", () => {
    expect(dayInMonth("2027-02", 30)).toBe("2027-02-28");
    expect(dayInMonth("2028-02", 30)).toBe("2028-02-29");
    expect(dayInMonth("2027-04", 31)).toBe("2027-04-30");
    expect(dayInMonth("2027-01", 31)).toBe("2027-01-31");
  });
});

describe("periodEnd: the first day that is no longer covered", () => {
  it("finds the next 15th or 30th", () => {
    expect(periodEnd(kinsenas, "2027-01-08")).toBe("2027-01-15");
    expect(periodEnd(kinsenas, "2027-01-16")).toBe("2027-01-30");
    expect(periodEnd(kinsenas, "2026-12-31")).toBe("2027-01-15");
  });

  it("uses the last day of February for the 30th", () => {
    expect(periodEnd(kinsenas, "2027-02-16")).toBe("2027-02-28");
    expect(periodEnd(kinsenas, "2028-02-16")).toBe("2028-02-29");
  });

  it("looks at the next payday when today is payday", () => {
    expect(periodEnd(kinsenas, "2027-01-15")).toBe("2027-01-30");
    expect(periodEnd(kinsenas, "2027-02-28")).toBe("2027-03-15");
    expect(periodEnd({ kind: "monthly", day: 31 }, "2027-01-31")).toBe(
      "2027-02-28",
    );
  });

  it("goes back to the 31st after a short month", () => {
    expect(periodEnd({ kind: "monthly", day: 31 }, "2027-02-28")).toBe(
      "2027-03-31",
    );
  });

  it("handles weekly pay, with 5 as Friday", () => {
    const fridays = { kind: "weekly", weekday: 5 } as const;
    expect(periodEnd(fridays, "2027-01-07")).toBe("2027-01-08");
    expect(periodEnd(fridays, "2027-01-08")).toBe("2027-01-15");
  });

  it("covers the chosen day itself when pay is not fixed", () => {
    const until = { kind: "until", date: "2027-01-20" } as const;
    expect(periodEnd(until, "2027-01-10")).toBe("2027-01-21");
    expect(periodEnd(until, "2027-01-20")).toBe("2027-01-21");
    expect(periodEnd(until, "2027-01-21")).toBeNull();
  });
});

describe("bills", () => {
  const bill = (over: Partial<Bill>): Bill => ({
    id: "b",
    title: "Rent",
    amount: 5000,
    repeat: "monthly",
    dueDate: "2027-01-10",
    dueDay: 10,
    ...over,
  });

  it("remembers the 31st after a short month", () => {
    const rent = bill({ dueDate: "2027-01-31", dueDay: 31 });
    const feb = nextDue(rent);
    expect(feb).toBe("2027-02-28");
    expect(nextDue({ ...rent, dueDate: feb })).toBe("2027-03-31");
  });

  it("keeps a Feb 29 yearly bill on Feb 29 when there is one", () => {
    const yearly = bill({
      repeat: "yearly",
      dueDate: "2027-02-28",
      dueDay: 29,
    });
    expect(nextDue(yearly)).toBe("2028-02-29");
  });

  it("counts bills before the end, not on it", () => {
    const dates = (b: Bill) =>
      billsBefore([b], "2027-01-08", "2027-01-15").map((d) => d.date);
    expect(dates(bill({ dueDate: "2027-01-14", dueDay: 14 }))).toEqual([
      "2027-01-14",
    ]);
    expect(dates(bill({ dueDate: "2027-01-15", dueDay: 15 }))).toEqual([]);
    expect(dates(bill({ dueDate: "2027-01-08", dueDay: 8 }))).toEqual([
      "2027-01-08",
    ]);
  });

  it("counts every week of a weekly bill", () => {
    const weekly = bill({ repeat: "weekly", dueDate: "2027-01-08" });
    expect(billsBefore([weekly], "2027-01-08", "2027-01-30")).toHaveLength(4);
  });

  it("counts a long overdue bill once, plus the ones still coming", () => {
    const weekly = bill({ repeat: "weekly", dueDate: "2026-06-05" });
    expect(
      billsBefore([weekly], "2027-01-08", "2027-01-15").map((d) => [
        d.date,
        d.overdue,
      ]),
    ).toEqual([
      ["2026-06-05", true],
      ["2027-01-08", false],
    ]);
  });

  it("asks for an overdue bill only once: paying it catches up", () => {
    const today = "2027-01-08";
    const late = bill({ repeat: "weekly", dueDate: "2026-12-23" });
    const next = dueAfterPaying(late, today);
    expect(next).toBe("2027-01-13");
    const overdue = billsBefore([{ ...late, dueDate: next }], today, "2027-01-15");
    expect(overdue.map((d) => d.overdue)).toEqual([false]);
  });

  it("moves one period when a bill is paid early or on the day", () => {
    const rent = bill({ dueDate: "2027-01-31", dueDay: 31 });
    expect(dueAfterPaying(rent, "2027-01-20")).toBe("2027-02-28");
    expect(dueAfterPaying(rent, "2027-01-31")).toBe("2027-02-28");
  });
});
