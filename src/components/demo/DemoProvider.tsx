"use client";

import { createContext, useContext, useMemo, useState } from "react";
import TrackrLoader from "@/components/ui/TrackrLoader";
import { useMounted } from "@/hooks/useMounted";
import { todayISO } from "@/lib/dates";
import { demoData, moveBalance, type MoneyData, type Mood } from "@/lib/demo";
import { homeFrom, type Home } from "@/lib/home";
import type { Transaction } from "@/lib/types";

export type NewEntry = Omit<Transaction, "id">;

interface DemoValue {
  data: MoneyData;
  home: Home;
  today: string;
  mood: Mood;
  setMood: (mood: Mood) => void;
  add: (entry: NewEntry) => void;
  /** The entry that can still be undone. */
  lastAdded: Transaction | null;
  undo: () => void;
  forgetLast: () => void;
}

const DemoContext = createContext<DemoValue | null>(null);

/** Made-up data that lives only in this tab. A refresh starts it over. */
export default function DemoProvider({ children }: { children: React.ReactNode }) {
  // The data is built around today, which the server can't know for the phone.
  if (!useMounted()) return <TrackrLoader />;
  return <DemoState>{children}</DemoState>;
}

function DemoState({ children }: { children: React.ReactNode }) {
  const [today] = useState(() => todayISO());
  const [mood, setMood] = useState<Mood>("ayos");
  const [data, setData] = useState(() => demoData("ayos", today));
  const [lastAdded, setLastAdded] = useState<Transaction | null>(null);

  const value = useMemo<DemoValue>(
    () => ({
      data,
      home: homeFrom({ ...data, today }),
      today,
      mood,
      setMood: (next) => {
        setMood(next);
        setData(demoData(next, today));
        setLastAdded(null);
      },
      add: (entry) => {
        const added = { ...entry, id: `mine-${data.transactions.length}` };
        setData((prev) => ({
          ...prev,
          accounts: moveBalance(prev.accounts, added, 1),
          transactions: [added, ...prev.transactions],
        }));
        setLastAdded(added);
      },
      lastAdded,
      undo: () => {
        if (!lastAdded) return;
        setData((prev) => {
          // Two quick taps must not move the balance twice.
          if (!prev.transactions.some((t) => t.id === lastAdded.id)) return prev;
          return {
            ...prev,
            accounts: moveBalance(prev.accounts, lastAdded, -1),
            transactions: prev.transactions.filter((t) => t.id !== lastAdded.id),
          };
        });
        setLastAdded(null);
      },
      forgetLast: () => setLastAdded(null),
    }),
    [data, today, mood, lastAdded],
  );

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo(): DemoValue {
  const value = useContext(DemoContext);
  if (!value) throw new Error("useDemo must be used within DemoProvider");
  return value;
}
