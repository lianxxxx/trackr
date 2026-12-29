import { describe, expect, it } from "vitest";
import { kayaBa } from "@/lib/kayaBa";

// ₱3,000 for 10 days, nothing spent yet today.
const ok = { free: 3000, today: 300, tomorrow: 300, daysLeft: 10 };

describe("kayaBa", () => {
  it("fits in today", () => {
    expect(kayaBa(120, ok)).toEqual({ answer: "today", leftToday: 180 });
    expect(kayaBa(300, ok)).toEqual({ answer: "today", leftToday: 0 });
  });

  it("fits, with less for each day after", () => {
    expect(kayaBa(1200, ok)).toEqual({ answer: "yes", perDay: 200 });
  });

  it("warns when it leaves less than half per day", () => {
    expect(kayaBa(2190, ok)).toEqual({ answer: "tight", perDay: 90 });
    expect(kayaBa(3000, ok)).toEqual({ answer: "tight", perDay: 0 });
  });

  it("says how much is missing, to the centavo", () => {
    expect(kayaBa(4200, ok)).toEqual({ answer: "no", missing: 1200 });
    expect(kayaBa(3000.01, ok)).toEqual({ answer: "no", missing: 0.01 });
    expect(kayaBa(100, { ...ok, free: -50, today: 0 })).toEqual({
      answer: "no",
      missing: 150,
    });
  });

  it("only has today on the last day", () => {
    const last = { free: 500, today: 500, tomorrow: null, daysLeft: 1 };
    expect(kayaBa(500, last)).toEqual({ answer: "today", leftToday: 0 });
    expect(kayaBa(501, last)).toEqual({ answer: "no", missing: 1 });
  });

  it("has no answer without a real price", () => {
    for (const price of [0, -5, NaN, Infinity]) {
      expect(kayaBa(price, ok)).toBeNull();
    }
  });

  it("compares with the days ahead, not with this morning", () => {
    // Overspent today: 230.76 a day is already the plan, so a peso is not tight.
    const over = { free: 3000, today: 0, tomorrow: 230.76, daysLeft: 14 };
    expect(kayaBa(1, over)).toEqual({ answer: "yes", perDay: 230.69 });
  });
});
