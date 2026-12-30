import { sumPesos } from "@/lib/money";
import type { Loan, LoanPayment } from "@/lib/types";

export interface OpenLoan extends Loan {
  payments: LoanPayment[];
  paid: number;
  left: number;
}

/** Each loan with its payments and what is left of it. */
export function withPayments(loans: Loan[], payments: LoanPayment[]): OpenLoan[] {
  return loans.map((loan) => {
    const mine = payments.filter((p) => p.loanId === loan.id);
    const paid = sumPesos(mine.map((p) => p.amount));
    return { ...loan, payments: mine, paid, left: sumPesos([loan.amount, -paid]) };
  });
}

/** What is still owed, one way. */
export const totalLeft = (loans: OpenLoan[], direction: Loan["direction"]) =>
  sumPesos(loans.filter((l) => l.direction === direction).map((l) => l.left));
