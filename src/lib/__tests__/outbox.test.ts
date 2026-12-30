import { describe, expect, it } from "vitest";
import { memoryOutbox, wasRefused, type Unsent } from "@/lib/outbox";

describe("unsent entries", () => {
  it("only stop trying when the database really said no", () => {
    for (const code of ["23503", "23514", "42501", "22P02"]) expect(wasRefused({ code }), code).toBe(true);
    // No signal, a timeout, an old login, a busy server: these can work later.
    for (const error of [{ code: "" }, { code: "PGRST303" }, { code: "40P01" }, new TypeError("Failed to fetch"), null]) {
      expect(wasRefused(error)).toBe(false);
    }
  });

  it("an undo made while the entry is on its way is not lost", async () => {
    const outbox = memoryOutbox();
    const item = { id: "1", userId: "a", entry: {} as Unsent["entry"] };
    await outbox.put(item);
    await outbox.put({ ...item, undo: true });
    await outbox.drop(item);
    await outbox.drop(item, { ...item, refused: true });
    expect(await outbox.all()).toEqual([{ ...item, undo: true }]);
    await outbox.drop({ ...item, undo: true });
    expect(await outbox.all()).toEqual([]);
  });
});
