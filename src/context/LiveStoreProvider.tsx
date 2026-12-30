"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import TrackrLoader from "@/components/ui/TrackrLoader";
import { useAuth } from "@/context/AuthContext";
import { StoreContext } from "@/context/StoreContext";
import { deviceOutbox, loadKept, saveKept, type Kept } from "@/lib/device";
import { liveStore } from "@/lib/liveStore";

/** AI text is not kept: it can be asked for again. */
const NOT_KEPT = ["insights"];
/** Opening must never hang on the phone's storage. */
const OPEN_MS = 1500;
const SAVE_MS = 400;

/** The real data, with a copy on this device for when there is no signal. */
export function LiveStoreProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [ready, setReady] = useState("");
  const value = useMemo(
    () => ({ store: liveStore(user.id), outbox: deviceOutbox(user.id), demo: false }),
    [user.id],
  );

  useEffect(() => {
    let gone = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const save = () => {
      clearTimeout(timer);
      timer = undefined;
      const kept = queryClient
        .getQueryCache()
        .getAll()
        .filter(
          ({ queryKey, state }) =>
            queryKey[1] === user.id &&
            state.data !== undefined &&
            !NOT_KEPT.includes(String(queryKey[0])),
        )
        .map(({ queryKey, state }): Kept => [queryKey, state.data]);
      if (kept.length > 0) void saveKept(user.id, kept).catch(() => {});
    };
    const late = new Promise<undefined>((resolve) => setTimeout(resolve, OPEN_MS));
    void Promise.race([loadKept(user.id), late])
      .catch(() => undefined)
      .then((kept) => {
        if (gone) return;
        for (const [key, data] of kept ?? []) {
          // Old on purpose: shown at once, and loaded again when there is signal.
          queryClient.setQueryData(key, data, { updatedAt: 0 });
        }
        setReady(user.id);
      });
    const stop = queryClient.getQueryCache().subscribe((event) => {
      if (event.type === "updated") timer ??= setTimeout(save, SAVE_MS);
    });
    // Phones close a hidden page without asking.
    const leaving = () => timer !== undefined && save();
    document.addEventListener("visibilitychange", leaving);
    return () => {
      gone = true;
      stop();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", leaving);
    };
  }, [queryClient, user.id]);

  if (ready !== user.id) return <TrackrLoader />;
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
