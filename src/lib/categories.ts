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

/** Their words are in copy.accounts. */
export const ACCOUNT_TYPES = ["bank", "ewallet", "cash", "credit"] as const;

export const categoriesFor = (type: "income" | "expense") =>
  type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
