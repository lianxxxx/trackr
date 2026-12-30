import type { Transaction } from "@/lib/types";

/** A quick entry, or its undo, that the database has not confirmed yet. */
export interface Unsent {
  /** The id of the entry, made on this phone. Sending it twice saves it once. */
  id: string;
  userId: string;
  entry: Transaction;
  undo?: boolean;
  /** The database said no, so it is not sent again unless the user asks. */
  refused?: boolean;
}

/** Where unsent entries wait. In the app it survives closing the browser. */
export interface Outbox {
  all(): Promise<Unsent[]>;
  put(item: Unsent): Promise<void>;
  /** Takes it out, unless it became something else meanwhile, like an undo. */
  drop(item: Unsent): Promise<void>;
}

export const sameStep = (a: Unsent | undefined, b: Unsent) =>
  !!a && !!a.undo === !!b.undo;

export function memoryOutbox(): Outbox {
  const items = new Map<string, Unsent>();
  return {
    all: async () => [...items.values()],
    put: async (item) => void items.set(item.id, item),
    drop: async (item) => {
      if (sameStep(items.get(item.id), item)) items.delete(item.id);
    },
  };
}

/**
 * True when the database read the entry and said no. Anything else (no signal, a
 * slow server, an old login) can still work later, so the entry keeps waiting.
 */
export function wasRefused(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" && /^(22|23|42|P0)\w{3}$/.test(code);
}
