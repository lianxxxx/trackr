"use client";

import type { User } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { createContext, useContext, useMemo, useState } from "react";
import TrackrLoader from "@/components/ui/TrackrLoader";
import { AuthContext } from "@/context/AuthContext";
import { StoreContext } from "@/context/StoreContext";
import { useMounted } from "@/hooks/useMounted";
import { todayISO } from "@/lib/dates";
import { demoData, type Mood } from "@/lib/demo";
import { createDemoStore } from "@/lib/demoStore";
import { memoryOutbox } from "@/lib/outbox";

interface DemoValue {
  mood: Mood;
  setMood: (mood: Mood) => void;
}

const DemoContext = createContext<DemoValue | null>(null);

/** Made-up data that lives only in this tab. A refresh starts it over. */
export default function DemoProvider({ children }: { children: React.ReactNode }) {
  // The data is built around today, which the server can't know for the phone.
  if (!useMounted()) return <TrackrLoader />;
  return <DemoState>{children}</DemoState>;
}

const start = (mood: Mood, run: number) => ({
  mood,
  run,
  store: createDemoStore(demoData(mood, todayISO())),
});

function DemoState({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [{ mood, run, store }, setState] = useState(() => start("ayos", 0));

  // Saved results are kept per user, so each situation is its own made-up user.
  const auth = useMemo(
    () => ({
      user: { id: `demo-${run}`, email: "demo@example.com" } as User,
      displayName: "Demo",
      logout: async () => router.push("/"),
    }),
    [run, router],
  );
  const data = useMemo(() => ({ store, outbox: memoryOutbox(), demo: true }), [store]);
  const value = useMemo(
    () => ({ mood, setMood: (next: Mood) => setState(start(next, run + 1)) }),
    [mood, run],
  );

  return (
    <DemoContext.Provider value={value}>
      <AuthContext.Provider value={auth}>
        <StoreContext.Provider value={data}>{children}</StoreContext.Provider>
      </AuthContext.Provider>
    </DemoContext.Provider>
  );
}

export function useDemo(): DemoValue {
  const value = useContext(DemoContext);
  if (!value) throw new Error("useDemo must be used within DemoProvider");
  return value;
}
