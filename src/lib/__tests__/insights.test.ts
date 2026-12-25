import { describe, expect, it } from "vitest";
import { toCsv } from "@/lib/csv";
import { friendlyError } from "@/lib/errors";
import { buildInsightPrompt, parseInsight } from "@/lib/insights";

const good = {
  summary: "ok",
  spendingPattern: "ok",
  monthOverMonth: "ok",
  budgetRecommendations: ["a"],
  savingsTips: ["b"],
  scoreLabel: "Good",
  score: "142",
};

describe("AI insights", () => {
  it("reads JSON wrapped in markdown and keeps the score in range", () => {
    const parsed = parseInsight("Sure!\n```json\n" + JSON.stringify(good) + "\n```");
    expect(parsed?.score).toBe(100);
  });

  it("rejects answers with missing parts instead of crashing the page", () => {
    expect(parseInsight(JSON.stringify({ ...good, savingsTips: undefined }))).toBeNull();
    expect(parseInsight("sorry, no")).toBeNull();
  });

  it("separates this month from last month", () => {
    const prompt = buildInsightPrompt(
      [
        { date: "2026-12-02", type: "expense", amount: 100, category: "Food" },
        { date: "2026-11-02", type: "expense", amount: 900, category: "Bills" },
        { date: "2025-12-02", type: "expense", amount: 7777, category: "Old" },
      ],
      "2026-12-25",
    );
    expect(prompt).toContain('"thisMonth":{"month":"Dec 2026","income":0,"expenses":100');
    expect(prompt).toContain('"lastMonth":{"month":"Nov 2026","income":0,"expenses":900');
    expect(prompt).not.toContain("7777");
  });
});

describe("safety helpers", () => {
  it("stops spreadsheet formulas in exports", () => {
    expect(toCsv([["=1+1", 'say "hi", ok', -5]])).toBe(`'=1+1,"say ""hi"", ok",-5`);
  });

  it("never shows raw database errors", () => {
    expect(friendlyError({ code: "XX000", message: "relation secret" })).not.toContain("secret");
    expect(friendlyError({ code: "invalid_credentials" })).toBe("Wrong email or password.");
    expect(friendlyError(new TypeError("Failed to fetch"))).toContain("internet");
  });
});
