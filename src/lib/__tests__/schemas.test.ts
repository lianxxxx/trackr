import { describe, expect, it } from "vitest";
import {
  accountSchema,
  goalSchema,
  registerSchema,
  transactionSchema,
  validate,
} from "@/lib/schemas";

const transaction = {
  title: " Lunch ",
  amount: "150.50",
  type: "expense",
  category: "Food",
  date: "2026-12-25",
  note: "",
  accountId: null,
};
const goal = {
  title: "Japan",
  category: "travel",
  targetAmount: "1000",
  currentAmount: "",
  deadline: "2027-05-01",
};

describe("form rules", () => {
  it("cleans a good transaction", () => {
    const { data } = validate(transactionSchema, transaction);
    expect(data).toMatchObject({ title: "Lunch", amount: 150.5 });
  });

  it("explains each bad transaction field", () => {
    const { errors } = validate(transactionSchema, {
      ...transaction,
      title: "  ",
      amount: "0",
      date: "",
    });
    expect(errors).toEqual({
      title: "Title is required.",
      amount: "Enter an amount greater than 0.",
      date: "Pick a date.",
    });
  });

  it("needs a balance but accepts 0 and negatives", () => {
    const account = { name: "BPI", type: "bank" };
    expect(validate(accountSchema, { ...account, balance: "" }).errors).toHaveProperty("balance");
    expect(validate(accountSchema, { ...account, balance: "-" }).errors).toHaveProperty("balance");
    expect(validate(accountSchema, { ...account, balance: "0" }).data?.balance).toBe(0);
    expect(validate(accountSchema, { ...account, balance: "-250.5" }).data?.balance).toBe(-250.5);
  });

  it("needs a goal deadline and saved can't pass the target", () => {
    expect(validate(goalSchema, goal).data?.currentAmount).toBe(0);
    expect(validate(goalSchema, { ...goal, deadline: "" }).errors).toHaveProperty("deadline");
    expect(validate(goalSchema, { ...goal, currentAmount: "2000" }).errors).toHaveProperty("currentAmount");
  });

  it("checks sign up details", () => {
    const { errors } = validate(registerSchema, {
      name: "",
      email: "nope",
      password: "short",
      confirmPassword: "other",
    });
    expect(Object.keys(errors ?? {})).toEqual(
      expect.arrayContaining(["name", "email", "password"]),
    );
  });
});
