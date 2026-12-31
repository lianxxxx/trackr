import { afterEach, describe, expect, it, vi } from "vitest";
import { getLanguage, LANGUAGES, setLanguage, words } from "@/lib/copy";
import { friendlyError } from "@/lib/errors";
import { loginSchema, transactionSchema, validate } from "@/lib/schemas";
import { singilMessage, TONES } from "@/lib/singil";

const { en, fil } = LANGUAGES;

/** Every text and function, with the path to it. */
const leaves = (value: unknown, path = ""): [string, unknown][] =>
  typeof value === "object" && value !== null
    ? Object.entries(value).flatMap(([key, v]) => leaves(v, `${path}.${key}`))
    : [[path, value]];

function browser(storage: Partial<Storage>) {
  vi.stubGlobal("window", {});
  vi.stubGlobal("localStorage", storage);
}
function withStorage() {
  const kept = new Map<string, string>();
  browser({
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, value) => void kept.set(key, value),
  });
  return kept;
}
afterEach(() => vi.unstubAllGlobals());

describe("the two word lists", () => {
  it("have the same words, and none is empty in English", () => {
    const shape = (list: unknown) => leaves(list).map(([path, v]) => `${path}: ${typeof v}`).sort();
    expect(shape(fil)).toEqual(shape(en));
    expect(leaves(en).filter(([, v]) => v === "")).toEqual([]);
    // "Maglista" needs no second half.
    expect(leaves(fil).filter(([, v]) => v === "").map(([path]) => path)).toEqual([".entry.addRest"]);
  });

  it("use no em dash", () => {
    const all = [en, fil].flatMap((list) => leaves(list).map(([, v]) => String(v)));
    expect(all.filter((text) => text.includes("\u2014"))).toEqual([]);
  });
});

describe("the chosen language", () => {
  it("starts in English and is kept on the device", () => {
    const kept = withStorage();
    expect(getLanguage()).toBe("en");
    setLanguage("fil");
    expect(kept.get("language")).toBe("fil");
    expect(words()).toBe(fil);
    setLanguage("en");
    expect(words()).toBe(en);
  });

  it("falls back to English when what was kept makes no sense", () => {
    withStorage().set("language", "klingon");
    expect(getLanguage()).toBe("en");
  });

  it("still switches when the browser keeps nothing", () => {
    const blocked = () => {
      throw new Error("blocked");
    };
    browser({ getItem: blocked, setItem: blocked });
    setLanguage("fil");
    expect(getLanguage()).toBe("fil");
    setLanguage("en");
    expect(getLanguage()).toBe("en");
  });

  it("changes form messages and errors at once", () => {
    withStorage();
    const blank = { title: "", amount: "", type: "expense", category: "Food", date: "", note: "" };
    expect(validate(transactionSchema, blank).errors?.title).toBe("Title is required.");
    setLanguage("fil");
    expect(validate(transactionSchema, blank).errors).toEqual({
      title: fil.form.needs.title,
      amount: fil.form.amount,
      date: fil.form.date,
    });
    expect(validate(loginSchema, { email: "x", password: "" }).errors).toEqual({
      email: fil.form.email,
      password: fil.form.needs.password,
    });
    expect(friendlyError({ code: "invalid_credentials" })).toBe(fil.errors.wrongLogin);
    expect(friendlyError(null)).toBe(fil.errors.generic);
  });

  it("asks nicely for a debt in Filipino too", () => {
    withStorage();
    setLanguage("fil");
    const loan = { person: "Bea", left: 300.3, paid: 200, date: "2027-01-04" };
    for (const tone of TONES) {
      const message = singilMessage(loan, tone, "2027-01-20");
      expect(message).toContain("Bea");
      expect(message).toContain("natitirang ₱300.30");
      expect(message).toContain("Jan 4");
      expect(message).not.toMatch(/pulis|kaso|demanda|ipapahiya|huling|kung hindi|utangero|mahiya|post/i);
    }
  });
});
