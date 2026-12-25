import { describe, expect, it } from "vitest";
import {
  daysUntil,
  formatDate,
  isValidISODate,
  monthLabel,
  shiftMonth,
  todayISO,
} from "@/lib/dates";

describe("dates", () => {
  it("uses today's date in Manila before 8am, not yesterday's", () => {
    const sevenAm = new Date("2026-12-24T23:00:00Z");
    expect(todayISO(sevenAm, "Asia/Manila")).toBe("2026-12-25");
    expect(todayISO(sevenAm)).toBe("2026-12-25");
  });

  it("counts a goal due today as 0 days left, not overdue", () => {
    expect(daysUntil("2026-12-25", "2026-12-25")).toBe(0);
    expect(daysUntil("2026-12-24", "2026-12-25")).toBe(-1);
    expect(daysUntil("2027-01-01", "2026-12-25")).toBe(7);
  });

  it("moves across years", () => {
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
  });

  it("formats dates and labels", () => {
    expect(formatDate("2026-12-25")).toBe("Dec 25, 2026");
    expect(formatDate("")).toBe("No date");
    expect(monthLabel("2026-02", true)).toContain("2026");
  });

  it("rejects dates that don't exist", () => {
    expect(isValidISODate("2026-02-28")).toBe(true);
    expect(isValidISODate("2026-02-31")).toBe(false);
    expect(isValidISODate("")).toBe(false);
  });
});
