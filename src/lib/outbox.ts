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
  /** False when it is only kept until this page closes. */
  put(item: Unsent): Promise<boolean>;
  /**
   * Takes it out, or puts `instead` in its place, unless it became something else
   * meanwhile, like an undo. Throws when the phone's storage does not work.
   */
  drop(item: Unsent, instead?: Unsent): Promise<void>;
}

export const sameStep = (a: Unsent | undefined, b: Unsent) =>
  !!a && !!a.undo === !!b.undo;

export function memoryOutbox(): Outbox {
  const items = new Map<string, Unsent>();
  return {
    all: async () => [...items.values()],
    put: async (item) => {
      items.set(item.id, item);
      return false;
    },
    drop: async (item, instead) => {
      if (!sameStep(items.get(item.id), item)) return;
      if (instead) items.set(item.id, instead);
      else items.delete(item.id);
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
