import * as z from "@/lib/zod";
import { words } from "@/lib/copy";
import type { Copy } from "@/lib/copy/en";
import { isValidISODate, todayISO } from "@/lib/dates";
import { MAX_AMOUNT } from "@/lib/money";
import type { PaySchedule } from "@/lib/schedule";

// One set of rules for every form. The same limits live in the database
// (supabase/migrations), so keep the two in step.

export const LIMITS = { title: 80, name: 60, category: 30, note: 300 };

type Form = Copy["form"];

/** A message in the language of the moment, not the one when the page opened. */
export const say = (pick: (t: Form) => string) => ({ error: () => pick(words().form) });
type Message = ReturnType<typeof say>;

const text = (field: keyof Form["needs"], max: number) =>
  z
    .string()
    .trim()
    .min(1, say((t) => t.needs[field]))
    .max(max, say((t) => t.tooLong(max)));

const toNumber = (raw: string) => (raw.trim() === "" ? NaN : Number(raw));

const tooBig = say((t) => t.tooBig);

const positiveAmount = (message: Message) =>
  z
    .string()
    .transform(toNumber)
    .refine((n) => n > 0, message)
    .refine((n) => !(n > MAX_AMOUNT), tooBig);

const date = (message: Message = say((t) => t.date)) => z.string().refine(isValidISODate, message);

const note = z
  .string()
  .trim()
  .max(LIMITS.note, say((t) => t.tooLong(LIMITS.note)));

const anyAmount = positiveAmount(say((t) => t.amount));

export const transactionSchema = z.object({
  title: text("title", LIMITS.title),
  amount: anyAmount,
  type: z.enum(["income", "expense"]),
  category: text("category", LIMITS.category),
  date: date(),
  note,
  accountId: z.string().nullish(),
});

const shortText = (max: number) =>
  z.string().trim().min(1, say((t) => t.required)).max(max, say((t) => t.tooLong(max)));

export const billSchema = z.object({
  title: shortText(LIMITS.title),
  amount: anyAmount,
  repeat: z.enum(["weekly", "monthly", "yearly"]),
  dueDate: date(),
  accountId: z.string().nullable(),
});

export const payBillSchema = z.object({
  amount: anyAmount,
  date: date(),
  accountId: z.string().nullable(),
});

export const transferSchema = z
  .object({
    fromAccount: z.string().min(1, say((t) => t.account)),
    toAccount: z.string().min(1, say((t) => t.account)),
    amount: anyAmount,
    fee: z
      .string()
      .transform((raw) => (raw.trim() === "" ? 0 : Number(raw)))
      .refine((n) => n >= 0 && n <= MAX_AMOUNT, say((t) => t.fee)),
    date: date(),
    note,
  })
  .refine((v) => v.fromAccount !== v.toAccount, {
    path: ["toAccount"],
    ...say((t) => t.sameAccount),
  });

export const loanSchema = z.object({
  person: shortText(LIMITS.name),
  direction: z.enum(["owed_to_me", "i_owe"]),
  amount: anyAmount,
  date: date(),
  dueDate: z.literal("").or(date()),
  note,
  accountId: z.string().nullable(),
});

/** A payment can't be more than what is left. */
export const loanPaymentSchema = (left: number) =>
  z.object({
    amount: anyAmount.refine(
      (n) => !(n > left),
      say((t) => t.onlyLeft(left)),
    ),
    date: date(),
    accountId: z.string().nullable(),
  });

export const accountSchema = z.object({
  name: text("accountName", LIMITS.name),
  type: z.enum(["bank", "ewallet", "cash", "credit"]),
  forSpending: z.boolean().default(true),
  balance: z
    .string()
    .transform(toNumber)
    .refine((n) => !Number.isNaN(n), say((t) => t.balance))
    .refine((n) => !(Math.abs(n) > MAX_AMOUNT), tooBig),
});

export const goalSchema = z
  .object({
    title: text("goalTitle", LIMITS.title),
    category: text("category", LIMITS.category),
    targetAmount: positiveAmount(say((t) => t.target)),
    currentAmount: z
      .string()
      .transform((raw) => (raw.trim() === "" ? 0 : Number(raw)))
      .refine((n) => n >= 0, say((t) => t.fee)),
    deadline: date(say((t) => t.targetDate)),
  })
  .refine((g) => g.currentAmount <= g.targetAmount, {
    path: ["currentAmount"],
    ...say((t) => t.overTarget),
  });

const wholeNumber = (min: number, max: number, message: Message) =>
  z
    .string()
    .transform(toNumber)
    .refine((n) => Number.isInteger(n) && n >= min && n <= max, message);
const payDay = wholeNumber(1, 31, say((t) => t.day));

/** When the next pay comes. The form keeps every field, only one kind counts. */
export const scheduleSchema = z.discriminatedUnion("kind", [
  z
    .object({ kind: z.literal("twice-monthly"), day1: payDay, day2: payDay })
    .refine((s) => s.day1 !== s.day2, {
      path: ["day2"],
      ...say((t) => t.otherDay),
    })
    .transform((s): PaySchedule => ({ kind: s.kind, days: [s.day1, s.day2] })),
  z
    .object({ kind: z.literal("monthly"), day1: payDay })
    .transform((s): PaySchedule => ({ kind: s.kind, day: s.day1 })),
  z
    .object({
      kind: z.literal("weekly"),
      weekday: wholeNumber(0, 6, say((t) => t.day)),
    })
    .transform((s): PaySchedule => ({ kind: s.kind, weekday: s.weekday })),
  z
    .object({
      kind: z.literal("until"),
      until: date().refine(
        (d) => d >= todayISO(),
        say((t) => t.fromToday),
      ),
    })
    .transform((s): PaySchedule => ({ kind: s.kind, date: s.until })),
]);

const optionalAmount = z
  .string()
  .transform((raw) => (raw.trim() === "" ? null : Number(raw)))
  .refine((n) => n === null || !Number.isNaN(n), say((t) => t.unreadable))
  .refine((n) => n === null || Math.abs(n) <= MAX_AMOUNT, tooBig);

/** The first time setup, also used to change the payday later. */
export const moneySetupSchema = z
  .object({
    schedule: scheduleSchema,
    setAside: optionalAmount.refine((n) => n === null || n >= 0, say((t) => t.fee)),
    /** Accounts to make, for someone who has none yet. */
    balances: z.record(z.string(), optionalAmount),
    /** Accounts to spend from, for someone who has some. */
    picked: z.array(z.string()),
  })
  .refine(
    (f) => f.picked.length > 0 || Object.values(f.balances).some((n) => n !== null),
    { path: ["accounts"], ...say((t) => t.atLeastOne) },
  );

const email = z
  .string()
  .trim()
  .min(1, say((t) => t.needs.email))
  .pipe(z.email(say((t) => t.email)));

// 72 bytes is the most Supabase Auth (bcrypt) will read.
const newPassword = z
  .string()
  .min(8, say((t) => t.shortPassword))
  .max(72, say((t) => t.longPassword));

const matching = {
  path: ["confirmPassword"],
  ...say((t) => t.noMatch),
};

export const loginSchema = z.object({
  email,
  password: z.string().min(1, say((t) => t.needs.password)),
});

export const registerSchema = z
  .object({
    name: text("name", LIMITS.name),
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
    currentPassword: z.string().min(1, say((t) => t.currentPassword)),
    password: newPassword,
    confirmPassword: z.string(),
  })
  .refine((f) => f.password === f.confirmPassword, matching);

export const nameSchema = z.object({ name: text("name", LIMITS.name) });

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
