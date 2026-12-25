import { z } from "@/lib/zod";
import { isValidISODate } from "@/lib/dates";
import { MAX_AMOUNT } from "@/lib/money";

// One set of rules for every form. The same limits live in the database
// (supabase/migrations), so keep the two in step.

export const LIMITS = { title: 80, name: 60, category: 30, note: 300 };

const text = (label: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `Keep it under ${max} characters.`);

const toNumber = (raw: string) => (raw.trim() === "" ? NaN : Number(raw));

const positiveAmount = (message: string) =>
  z
    .string()
    .transform(toNumber)
    .refine((n) => n > 0, message)
    .refine((n) => !(n > MAX_AMOUNT), "That amount is too large.");

const date = (message: string) => z.string().refine(isValidISODate, message);

export const transactionSchema = z.object({
  title: text("Title", LIMITS.title),
  amount: positiveAmount("Enter an amount greater than 0."),
  type: z.enum(["income", "expense"]),
  category: text("Category", LIMITS.category),
  date: date("Pick a date."),
  note: z
    .string()
    .trim()
    .max(LIMITS.note, `Keep it under ${LIMITS.note} characters.`),
  accountId: z.string().nullish(),
});

export const accountSchema = z.object({
  name: text("Account name", LIMITS.name),
  type: z.enum(["bank", "ewallet", "cash", "credit"]),
  balance: z
    .string()
    .transform(toNumber)
    .refine((n) => !Number.isNaN(n), "Enter the current balance.")
    .refine((n) => !(Math.abs(n) > MAX_AMOUNT), "That amount is too large."),
});

export const goalSchema = z
  .object({
    title: text("Goal title", LIMITS.title),
    category: text("Category", LIMITS.category),
    targetAmount: positiveAmount("Enter a target greater than 0."),
    currentAmount: z
      .string()
      .transform((raw) => (raw.trim() === "" ? 0 : Number(raw)))
      .refine((n) => n >= 0, "Enter 0 or more."),
    deadline: date("Pick a target date."),
  })
  .refine((g) => g.currentAmount <= g.targetAmount, {
    path: ["currentAmount"],
    message: "This can't be more than the target.",
  });

const email = z
  .string()
  .trim()
  .min(1, "Email is required.")
  .pipe(z.email("Enter a valid email, like name@example.com."));

// 72 bytes is the most Supabase Auth (bcrypt) will read.
const newPassword = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use 72 characters or fewer.");

const matching = {
  path: ["confirmPassword"],
  message: "Passwords don't match.",
};

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required."),
});

export const registerSchema = z
  .object({
    name: text("Name", LIMITS.name),
    email,
    password: newPassword,
    confirmPassword: z.string(),
  })
  .refine((f) => f.password === f.confirmPassword, matching);

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ password: newPassword, confirmPassword: z.string() })
  .refine((f) => f.password === f.confirmPassword, matching);

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    password: newPassword,
    confirmPassword: z.string(),
  })
  .refine((f) => f.password === f.confirmPassword, matching);

export const nameSchema = z.object({ name: text("Name", LIMITS.name) });

export type FieldErrors = Record<string, string>;

/** Checks a form and returns clean data, or one message per field. */
export function validate<S extends z.ZodType>(
  schema: S,
  values: unknown,
): { data: z.output<S>; errors: null } | { data: null; errors: FieldErrors } {
  const result = schema.safeParse(values);
  if (result.success) return { data: result.data, errors: null };
  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const field = String(issue.path[0] ?? "form");
    errors[field] ??= issue.message;
  }
  return { data: null, errors };
}
