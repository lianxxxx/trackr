import { describe, expect, it } from "vitest";
import { billsCalendar } from "@/lib/calendar";
import { planRows } from "@/lib/csv";
import { totalLeft, withPayments } from "@/lib/loans";
import type { Bill } from "@/lib/schedule";
import { billSchema, loanPaymentSchema, loanSchema, transferSchema, validate } from "@/lib/schemas";
import { singilMessage, TONES } from "@/lib/singil";
import type { Loan } from "@/lib/types";

const loan: Loan = { id: "1", person: "Bea", direction: "owed_to_me", amount: 500.3, date: "2027-01-04", dueDate: "", note: "", accountId: null };

describe("utang", () => {
  it("adds up part payments in centavos", () => {
    const open = withPayments(
      [loan, { ...loan, id: "2", direction: "i_owe", amount: 50 }],
      [
        { id: "a", loanId: "1", amount: 200.1, date: "2027-01-05", accountId: null },
        { id: "b", loanId: "1", amount: 300.2, date: "2027-01-06", accountId: null },
      ],
    );
    expect(open.map((l) => l.left)).toEqual([0, 50]);
    expect(totalLeft(open, "owed_to_me")).toBe(0);
    expect(totalLeft(open, "i_owe")).toBe(50);
  });

  it("asks nicely in every mood, with the name, what is left and the date", () => {
    const messages = TONES.map((tone) => singilMessage({ ...loan, paid: 200, left: 300.3 }, tone));
    expect(new Set(messages).size).toBe(3);
    for (const message of messages) {
      expect(message).toContain("Bea");
      expect(message).toContain("remaining ₱300.30");
      expect(message).toContain("Jan 4");
      expect(message).not.toMatch(/pulis|kaso|demanda|ipapahiya|huling|kung hindi|utangero|mahiya|post|police|case|sue|shame|tell everyone|last warning|or else/i);
    }
  });
});

describe("the calendar file", () => {
  const bill: Bill = { id: "b1", title: "Kuryente, tubig; at iba pa", amount: 1850, repeat: "monthly", dueDate: "2027-02-28", dueDay: 31 };
  const lines = (b: Partial<Bill>) =>
    billsCalendar([{ ...bill, ...b }], new Date("2027-01-04T01:02:03.456Z")).replace(/\r\n /g, "").split("\r\n");

  it("repeats the way the app does", () => {
    const rrule = (b: Partial<Bill>) => lines(b).find((l) => l.startsWith("RRULE"));
    expect(rrule({})).toBe("RRULE:FREQ=MONTHLY;BYMONTHDAY=28,29,30,31;BYSETPOS=-1");
    expect(rrule({ dueDay: 29 })).toBe("RRULE:FREQ=MONTHLY;BYMONTHDAY=28,29;BYSETPOS=-1");
    expect(rrule({ dueDay: 28 })).toBe("RRULE:FREQ=MONTHLY;BYMONTHDAY=28");
    expect(rrule({ dueDay: 5, dueDate: "2027-02-05" })).toBe("RRULE:FREQ=MONTHLY;BYMONTHDAY=5");
    expect(rrule({ repeat: "weekly" })).toBe("RRULE:FREQ=WEEKLY");
    expect(rrule({ repeat: "yearly", dueDay: 29 })).toBe("RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=28,29;BYSETPOS=-1");
  });

  it("follows the file format", () => {
    const text = lines({});
    expect(text).toContain("DTSTAMP:20270104T010203Z");
    expect(text).toContain("DTSTART;VALUE=DATE:20270228");
    expect(text).toContain("DTEND;VALUE=DATE:20270301");
    expect(text).toContain("SUMMARY:Kuryente\\, tubig\\; at iba pa (₱1\\,850)");
    const raw = billsCalendar([{ ...bill, title: "₱".repeat(80) }]);
    for (const line of raw.split("\r\n")) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    }
    expect(raw.replace(/\r\n /g, "")).toContain("₱".repeat(80));
  });
});

describe("the export", () => {
  it("has bills, transfers, utang and payments, with the money going the right way", () => {
    const rows = planRows({
      bills: [{ id: "b", title: "Renta", amount: 5000, repeat: "monthly", dueDate: "2027-02-28", dueDay: 31, accountId: "bpi" }],
      transfers: [{ id: "t", fromAccount: "bpi", toAccount: null, amount: 50, fee: 15, date: "2027-01-04", note: "" }],
      loans: withPayments(
        [{ ...loan, accountId: "bpi" }, { ...loan, id: "2", direction: "i_owe", accountId: "bpi" }],
        [
          { id: "a", loanId: "1", amount: 200, date: "2027-01-05", accountId: "bpi" },
          { id: "c", loanId: "2", amount: 100, date: "2027-01-06", accountId: "bpi" },
        ],
      ),
      accounts: [{ id: "bpi", name: "BPI", type: "bank", balance: 0, forSpending: true }],
    });
    expect(rows.every((row) => row.length === rows[0].length)).toBe(true);
    // Kind, amount, from, to
    expect(rows.slice(1).map((r) => [r[0], r[3], r[7], r[8]])).toEqual([
      ["Bill", 5000, "BPI", ""],
      ["Transfer", 50, "BPI", ""],
      ["Lent", 500.3, "BPI", ""],
      ["Paid back to me", 200, "", "BPI"],
      ["Borrowed", 500.3, "", "BPI"],
      ["I paid back", 100, "BPI", ""],
    ]);
  });
});

describe("forms", () => {
  it("name the field that needs fixing", () => {
    const wrong = (schema: Parameters<typeof validate>[0], values: object) =>
      Object.keys(validate(schema, values).errors ?? {});
    const transfer = { fromAccount: "a", toAccount: "b", amount: "50", fee: "", date: "2027-01-04", note: "" };
    expect(validate(transferSchema, transfer).data).toMatchObject({ amount: 50, fee: 0 });
    expect(wrong(transferSchema, { ...transfer, toAccount: "a" })).toEqual(["toAccount"]);
    expect(wrong(transferSchema, { ...transfer, fee: "-1" })).toEqual(["fee"]);
    expect(wrong(transferSchema, { ...transfer, fee: "." })).toEqual(["fee"]);
    expect(wrong(loanSchema, { ...loan, amount: "0", person: " " })).toEqual(["person", "amount"]);
    expect(validate(loanSchema, { ...loan, amount: "5" }).data?.dueDate).toBe("");
    const pay = { date: "2027-01-04", accountId: null };
    expect(wrong(loanPaymentSchema(300), { ...pay, amount: "300.01" })).toEqual(["amount"]);
    expect(validate(loanPaymentSchema(300), { ...pay, amount: "300" }).data?.amount).toBe(300);
    expect(wrong(billSchema, { title: "", amount: "", repeat: "daily", dueDate: "", accountId: null })).toEqual(["title", "amount", "repeat", "dueDate"]);
  });
});
