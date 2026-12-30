import { memoryOutbox, sameStep, type Outbox, type Unsent } from "@/lib/outbox";
import { storedUser } from "@/lib/supabase";

// What Trackr keeps on this device, so it opens without signal: the last data it
// loaded, and the entries that were not sent yet. Logging out clears both.

/** One saved query: its key and its data. */
export type Kept = [key: readonly unknown[], data: unknown];

/** A broken storage may never answer. The app must still open without it. */
const OPEN_MS = 1500;

let opened: Promise<IDBDatabase> | undefined;

function open(): Promise<IDBDatabase> {
  opened ??= new Promise((resolve, reject) => {
    const request = indexedDB.open("trackr", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("data");
      request.result.createObjectStore("outbox", { keyPath: "id" });
    };
    request.onsuccess = () => {
      // The browser can close it, for example when the user clears site data.
      request.result.onclose = () => (opened = undefined);
      // Also when it answers after the time was up.
      opened = Promise.resolve(request.result);
      resolve(request.result);
    };
    request.onerror = () => {
      opened = undefined;
      reject(request.error);
    };
    setTimeout(() => reject(new Error("Storage does not answer")), OPEN_MS);
  });
  return opened;
}

/** Runs one step on one store. Resolves only once it is really on the disk. */
async function on<T>(
  store: "data" | "outbox",
  step: (store: IDBObjectStore, answer: (value: T) => void) => void,
): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, "readwrite");
    let value: T;
    step(tx.objectStore(store), (v) => (value = v));
    tx.oncomplete = () => resolve(value);
    tx.onabort = tx.onerror = () => reject(tx.error);
  });
}

export const loadKept = (userId: string) =>
  on<Kept[] | undefined>("data", (store, answer) => {
    const request = store.get(userId);
    request.onsuccess = () => answer(request.result);
  });

export async function saveKept(userId: string, kept: Kept[]) {
  // Logged out meanwhile: nothing may be written back.
  if (storedUser()?.id !== userId) return;
  await on<void>("data", (store) => store.put(kept, userId));
}

export const clearKept = () => on<void>("data", (store) => store.clear());
/** Only your own: someone else's unsent entries wait until they log in again. */
export const clearOutbox = (userId: string) =>
  on<void>("outbox", (store) => {
    const request = store.openCursor();
    request.onsuccess = () => {
      const row = request.result;
      if (!row) return;
      if ((row.value as Unsent).userId === userId) row.delete();
      row.continue();
    };
  });

export function deviceOutbox(userId: string): Outbox {
  // Some private windows have no storage. Entries still work while it is open.
  const spare = memoryOutbox();
  return {
    all: async () => {
      const saved = await on<Unsent[]>("outbox", (store, answer) => {
        const request = store.getAll();
        request.onsuccess = () => answer(request.result);
      }).catch(() => []);
      return [...saved.filter((item) => item.userId === userId), ...(await spare.all())];
    },
    put: (item) =>
      on<void>("outbox", (store) => store.put(item)).then(
        async () => {
          // An older step of the same entry must not be sent after this one.
          for (const old of await spare.all()) if (old.id === item.id) await spare.drop(old);
          return true;
        },
        () => spare.put(item),
      ),
    drop: async (item, instead) => {
      if ((await spare.all()).some((old) => old.id === item.id)) return spare.drop(item, instead);
      await on<void>("outbox", (store) => {
        const request = store.get(item.id);
        request.onsuccess = () => {
          if (!sameStep(request.result, item)) return;
          if (instead) store.put(instead);
          else store.delete(item.id);
        };
      });
    },
  };
}
