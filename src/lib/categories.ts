const EXPENSE_CATEGORIES = [
  "Food",
  "Transport",
  "Shopping",
  "Bills",
  "Health",
  "Entertainment",
  "Other",
];

const INCOME_CATEGORIES = ["Salary", "Freelance", "Investment", "Other"];

export const GOAL_CATEGORIES = [
  "travel",
  "emergency",
  "gadget",
  "education",
  "other",
];

export const ACCOUNT_TYPES = {
  bank: { label: "Bank Account", short: "Bank" },
  ewallet: { label: "E-Wallet", short: "E-Wallet" },
  cash: { label: "Cash", short: "Cash" },
  credit: { label: "Credit Card", short: "Credit" },
} as const;

export const categoriesFor = (type: "income" | "expense") =>
  type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
