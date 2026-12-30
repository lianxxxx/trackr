import { addDays } from "@/lib/dates";
import type { Bill } from "@/lib/schedule";
import type {
  Account,
  Goal,
  Loan,
  LoanPayment,
  MoneySettings,
  Transaction,
  Transfer,
} from "@/lib/types";

// Made-up data for /demo. It is built around today, so the demo always shows a
// payday 11 days away. It never leaves the browser.

export const MOODS = ["ayos", "ingat", "peligro", "kulang"] as const;
export type Mood = (typeof MOODS)[number];

export interface MoneyData extends MoneySettings {
  accounts: Account[];
  transactions: Transaction[];
  bills: Bill[];
  goals: Goal[];
  transfers: Transfer[];
  loans: Loan[];
  loanPayments: LoanPayment[];
}

const DAYS_TO_PAYDAY = 11;
const HISTORY_DAYS = 130;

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
  for (let ago = 1; ago <= HISTORY_DAYS; ago++) {
    for (const [title, amount, ...rest] of DAYS[(ago - 1) % DAYS.length]) {
      // Older weeks cost a little less or more, so months can be compared.
      add(ago, [title, amount + (ago > 34 ? ((ago * 3) % 7) * 4 - 8 : 0), ...rest]);
    }
    if (ago % 30 === 6) add(ago, ["Internet", 1299, "Bills", "bpi"]);
    if (ago % 30 === 19) add(ago, ["Sahod", 16500, "Salary", "bpi"], "income");
    if (ago === 12) add(ago, ["Sapatos", 2495, "Shopping", "bpi"]);
    if (ago === 51) add(ago, ["Regalo kay Mama", 1500, "Shopping", "gcash"]);
    if (ago === 77) add(ago, ["Dentista", 1800, "Health", "bpi"]);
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
    transactions,
    transfers: [
      { id: "lipat-1", fromAccount: "bpi", toAccount: "gcash", amount: 1500, fee: 0, date: addDays(today, -4), note: "" },
    ],
    loans: [
      { id: "utang-bea", person: "Bea", direction: "owed_to_me", amount: 500, date: addDays(today, -16), dueDate: addDays(today, -2), note: "Concert ticket", accountId: "gcash" },
      { id: "utang-kuya", person: "Kuya Jun", direction: "i_owe", amount: 2000, date: addDays(today, -21), dueDate: addDays(today, 13), note: "", accountId: "bpi" },
    ],
    loanPayments: [
      { id: "bayad-bea", loanId: "utang-bea", amount: 200, date: addDays(today, -5), accountId: "gcash" },
    ],
    goals: [
      {
        id: "baguio",
        title: "Baguio kasama ang barkada",
        category: "travel",
        targetAmount: 8000,
        currentAmount: 3500,
        deadline: addDays(today, 75),
      },
      {
        id: "emergency",
        title: "Emergency fund",
        category: "emergency",
        targetAmount: 30000,
        currentAmount: 12000,
        deadline: addDays(today, 240),
      },
    ],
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
