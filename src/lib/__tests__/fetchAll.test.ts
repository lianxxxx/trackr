import { describe, expect, it } from "vitest";
import { fetchAll } from "@/lib/fetchAll";

const source = (size: number) => {
  const all = Array.from({ length: size }, (_, id) => ({ id }));
  return { all, page: async (from: number, to: number) => ({ data: all.slice(from, to + 1), error: null }) };
};

describe("fetchAll", () => {
  it("gets every row once and in order, whatever the size", async () => {
    for (const size of [0, 1, 999, 1000, 1001, 5000, 5001, 9000, 9500]) {
      const { all, page } = source(size);
      expect(await fetchAll(page), String(size)).toEqual(all);
    }
  });

  it("fails when any page fails, instead of leaving rows out", async () => {
    const { page } = source(5000);
    const broken = async (from: number, to: number) =>
      from === 3000 ? { data: null, error: { code: "57014" } } : page(from, to);
    await expect(fetchAll(broken)).rejects.toMatchObject({ code: "57014" });
  });

  it("counts a row once when another phone adds one while reading", async () => {
    const { all, page } = source(2500);
    const moved = async (from: number, to: number) =>
      from === 0 ? page(from, to) : { data: [{ id: -1 }, ...all].slice(from, to + 1), error: null };
    expect(await fetchAll(moved)).toEqual(all);
  });
});
