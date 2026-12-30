import * as z from "@/lib/zod";
import { copy } from "@/lib/copy";
import { isValidISODate, todayISO } from "@/lib/dates";
import { MAX_AMOUNT } from "@/lib/money";
import type { PaySchedule } from "@/lib/schedule";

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

const positiveAmount = (message: string, tooBig = "That amount is too large.") =>
  z
    .string()
    .transform(toNumber)
    .refine((n) => n > 0, message)
    .refine((n) => !(n > MAX_AMOUNT), tooBig);

const date = (message: string) => z.string().refine(isValidISODate, message);

const note = z
  .string()
  .trim()
  .max(LIMITS.note, `Keep it under ${LIMITS.note} characters.`);

export const transactionSchema = z.object({
  title: text("Title", LIMITS.title),
  amount: positiveAmount("Enter an amount greater than 0."),
  type: z.enum(["income", "expense"]),
  category: text("Category", LIMITS.category),
  date: date("Pick a date."),
  note: note,
  accountId: z.string().nullish(),
});

// Bills, utang and transfers are in Taglish, like their screens.
const t = copy.form;
const filText = (max: number) =>
  z.string().trim().min(1, t.required).max(max, t.tooLong(max));
const filNote = z.string().trim().max(LIMITS.note, t.tooLong(LIMITS.note));
const filAmount = positiveAmount(t.amount, t.tooBig);

export const billSchema = z.object({
  title: filText(LIMITS.title),
  amount: filAmount,
  repeat: z.enum(["weekly", "monthly", "yearly"]),
  dueDate: date(t.date),
  accountId: z.string().nullable(),
});

export const payBillSchema = z.object({
  amount: filAmount,
  date: date(t.date),
  accountId: z.string().nullable(),
});

export const transferSchema = z
  .object({
    fromAccount: z.string().min(1, t.account),
    toAccount: z.string().min(1, t.account),
    amount: filAmount,
    fee: z
      .string()
      .transform((raw) => (raw.trim() === "" ? 0 : Number(raw)))
      .refine((n) => n >= 0 && n <= MAX_AMOUNT, t.fee),
    date: date(t.date),
    note: filNote,
  })
  .refine((v) => v.fromAccount !== v.toAccount, {
    path: ["toAccount"],
    message: t.sameAccount,
  });

export const loanSchema = z.object({
  person: filText(LIMITS.name),
  direction: z.enum(["owed_to_me", "i_owe"]),
  amount: filAmount,
  date: date(t.date),
  dueDate: z.literal("").or(date(t.date)),
  note: filNote,
  accountId: z.string().nullable(),
});

/** A payment can't be more than what is left. */
export const loanPaymentSchema = (left: number) =>
  z.object({
    amount: filAmount.refine(
      (n) => !(n > left),
      t.onlyLeft(left),
    ),
    date: date(t.date),
    accountId: z.string().nullable(),
  });

export const accountSchema = z.object({
  name: text("Account name", LIMITS.name),
  type: z.enum(["bank", "ewallet", "cash", "credit"]),
  forSpending: z.boolean().default(true),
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

const wholeNumber = (min: number, max: number, message: string) =>
  z
    .string()
    .transform(toNumber)
    .refine((n) => Number.isInteger(n) && n >= min && n <= max, message);
const payDay = wholeNumber(1, 31, "Pumili ng araw.");

/** When the next pay comes. The form keeps every field, only one kind counts. */
export const scheduleSchema = z.discriminatedUnion("kind", [
  z
    .object({ kind: z.literal("twice-monthly"), day1: payDay, day2: payDay })
    .refine((s) => s.day1 !== s.day2, {
      path: ["day2"],
      message: "Pumili ng ibang araw.",
    })
    .transform((s): PaySchedule => ({ kind: s.kind, days: [s.day1, s.day2] })),
  z
    .object({ kind: z.literal("monthly"), day1: payDay })
    .transform((s): PaySchedule => ({ kind: s.kind, day: s.day1 })),
  z
    .object({
      kind: z.literal("weekly"),
      weekday: wholeNumber(0, 6, "Pumili ng araw."),
    })
    .transform((s): PaySchedule => ({ kind: s.kind, weekday: s.weekday })),
  z
    .object({
      kind: z.literal("until"),
      until: date("Pumili ng petsa.").refine(
        (d) => d >= todayISO(),
        "Pumili ng petsa mula ngayon.",
      ),
    })
    .transform((s): PaySchedule => ({ kind: s.kind, date: s.until })),
]);

const optionalAmount = z
  .string()
  .transform((raw) => (raw.trim() === "" ? null : Number(raw)))
  .refine((n) => n === null || !Number.isNaN(n), "Hindi mabasa ang halaga.")
  .refine((n) => n === null || Math.abs(n) <= MAX_AMOUNT, "Masyadong malaki.");

/** The first time setup, also used to change the payday later. */
export const moneySetupSchema = z
  .object({
    schedule: scheduleSchema,
    setAside: optionalAmount.refine((n) => n === null || n >= 0, "0 o mas mataas."),
    /** Accounts to make, for someone who has none yet. */
    balances: z.record(z.string(), optionalAmount),
    /** Accounts to spend from, for someone who has some. */
    picked: z.array(z.string()),
  })
  .refine(
    (f) => f.picked.length > 0 || Object.values(f.balances).some((n) => n !== null),
    { path: ["accounts"], message: "Maglagay ng kahit isa." },
  );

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
    // The last part names the field, also inside a group.
    const field = String(issue.path.at(-1) ?? "form");
    errors[field] ??= issue.message;
  }
  return { data: null, errors };
}
