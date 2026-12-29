import { addDays } from "@/lib/dates";
import { sumPesos } from "@/lib/money";
import type { Bill, PaySchedule } from "@/lib/schedule";
import type { Account, Transaction } from "@/lib/types";

// Made-up data for /demo. It is built around today, so the demo always shows a
// payday 11 days away. It never leaves the browser.

export const MOODS = ["ayos", "ingat", "peligro", "kulang"] as const;
export type Mood = (typeof MOODS)[number];

export interface MoneyData {
  accounts: Account[];
  spendingIds: string[];
  transactions: Transaction[];
  bills: Bill[];
  setAside: number;
  schedule: PaySchedule;
}

const DAYS_TO_PAYDAY = 11;

type Item = [title: string, amount: number, category: string, account: string];

/** One line per day, starting yesterday. Repeats when it runs out. */
const DAYS: Item[][] = [
  [["Jeep", 26, "Transport", "cash"], ["Tapsilog", 95, "Food", "cash"], ["Milktea", 120, "Food", "gcash"]],
  [["Jeep", 26, "Transport", "cash"], ["Lunch sa karinderya", 85, "Food", "cash"]],
  [["Angkas pauwi", 148, "Transport", "gcash"], ["Kape", 75, "Food", "gcash"], ["Ulam", 110, "Food", "cash"]],
  [["Load", 99, "Other", "gcash"], ["Lunch sa karinderya", 90, "Food", "cash"]],
  [["Jeep", 26, "Transport", "cash"], ["Fishball", 35, "Food", "cash"], ["Ulam", 130, "Food", "cash"]],
  [["Jollibee kasama si Bea", 245, "Food", "gcash"], ["Jeep", 26, "Transport", "cash"]],
  [["Gamot sa sipon", 68, "Health", "cash"], ["Lugaw", 45, "Food", "cash"], ["MRT", 28, "Transport", "cash"]],
];

const BALANCES: Record<Mood, [gcash: number, bpi: number, cash: number]> = {
  ayos: [2840, 5650, 760],
  ingat: [1620, 4150, 480],
  peligro: [285, 2050, 215],
  kulang: [120, 1650, 85],
};

export function demoData(mood: Mood, today: string): MoneyData {
  const transactions: Transaction[] = [];
  const add = (ago: number, item: Item, type: Transaction["type"] = "expense") =>
    transactions.push({
      id: `demo-${transactions.length}`,
      title: item[0],
      amount: item[1],
      category: item[2],
      accountId: item[3],
      type,
      date: addDays(today, -ago),
      note: "",
    });

  if (mood !== "peligro") add(0, ["Pandesal at kape", 45, "Food", "cash"]);
  add(0, ["Jeep", 26, "Transport", "cash"]);
  for (let ago = 1; ago <= 34; ago++) {
    for (const item of DAYS[(ago - 1) % DAYS.length]) add(ago, item);
    if (ago === 4) add(ago, ["Sahod", 14500, "Salary", "bpi"], "income");
    if (ago === 6) add(ago, ["Internet", 1299, "Bills", "bpi"]);
    if (ago === 12) add(ago, ["Sapatos", 2495, "Shopping", "bpi"]);
    if (ago === 19) add(ago, ["Sahod", 14500, "Salary", "bpi"], "income");
    if (ago === 23) add(ago, ["Raket kay Tita Baby", 2500, "Freelance", "gcash"], "income");
  }

  const [gcash, bpi, cash] = BALANCES[mood];
  const bill = (id: string, title: string, amount: number, inDays: number): Bill => {
    const dueDate = addDays(today, inDays);
    return { id, title, amount, repeat: "monthly", dueDate, dueDay: Number(dueDate.slice(8)) };
  };

  return {
    accounts: [
      { id: "gcash", name: "GCash", type: "ewallet", balance: gcash },
      { id: "bpi", name: "BPI Payroll", type: "bank", balance: bpi },
      { id: "cash", name: "Cash", type: "cash", balance: cash },
      { id: "card", name: "Credit card", type: "credit", balance: -3200 },
    ],
    spendingIds: ["gcash", "bpi", "cash"],
    transactions,
    // Peligro has no bills, so it can still show a small number above 0.
    bills:
      mood === "peligro"
        ? []
        : [bill("meralco", "Meralco", 1850, 3), bill("netflix", "Netflix", 249, 8)],
    setAside: 2000,
    schedule: {
      kind: "monthly",
      day: Number(addDays(today, DAYS_TO_PAYDAY).slice(8)),
    },
  };
}

/** Does what the database trigger does: 1 applies an entry, -1 undoes it. */
export function moveBalance(
  accounts: Account[],
  entry: Pick<Transaction, "type" | "amount" | "accountId">,
  direction: 1 | -1,
): Account[] {
  const change = (entry.type === "income" ? 1 : -1) * direction * entry.amount;
  return accounts.map((a) =>
    a.id === entry.accountId
      ? { ...a, balance: sumPesos([a.balance, change]) }
      : a,
  );
}
