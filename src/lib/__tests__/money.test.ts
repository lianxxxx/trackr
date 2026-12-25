import { describe, expect, it } from "vitest";
import {
  cleanAmount,
  displayAmount,
  formatPeso,
  formatPesoShort,
  sumPesos,
} from "@/lib/money";

const type = (keys: string, allowNegative = false) => {
  let raw = "";
  for (const key of keys) raw = cleanAmount(displayAmount(raw) + key, allowNegative);
  return raw;
};

describe("money", () => {
  it("lets you type centavos one key at a time", () => {
    expect(type("100.5")).toBe("100.5");
    expect(type("1234567.89")).toBe("1234567.89");
    expect(displayAmount("1234567.8")).toBe("1,234,567.8");
    expect(displayAmount("100.")).toBe("100.");
  });

  it("ignores extra dots, letters and a third decimal", () => {
    expect(type("1.2.345")).toBe("1.23");
    expect(cleanAmount("₱1,500abc")).toBe("1500");
    expect(cleanAmount("007")).toBe("7");
  });

  it("allows a minus sign only when asked (credit cards)", () => {
    expect(type("-500", true)).toBe("-500");
    expect(displayAmount("-1500")).toBe("-1,500");
    expect(type("-500")).toBe("500");
  });

  it("adds and formats without rounding noise", () => {
    expect(sumPesos([0.1, 0.2])).toBe(0.3);
    expect(formatPeso(1234.5)).toBe("₱1,234.50");
    expect(formatPeso(1234)).toBe("₱1,234");
    expect(formatPeso(-5)).toBe("-₱5");
    expect(formatPesoShort(250)).toBe("₱250");
    expect(formatPesoShort(1500)).toBe("₱1.5k");
  });
});
