"use client";

import { useMemo } from "react";
import { useCollection } from "@/hooks/useCollection";
import { copy } from "@/lib/copy";
import { withPayments } from "@/lib/loans";
import type { Loan, LoanPayment } from "@/lib/types";

/** Every loan with its payments and what is left of it. */
export function useLoans() {
  const loans = useCollection<Loan>({
    table: "loans",
    noun: { one: "Utang", many: "utang" },
    said: copy.utang.said,
  });
  const payments = useCollection<LoanPayment>({
    table: "loan_payments",
    noun: { one: "Payment", many: "payments" },
    said: copy.utang.paymentSaid,
  });
  const all = useMemo(
    () => withPayments(loans.items, payments.items),
    [loans.items, payments.items],
  );
  return {
    loans: all,
    loading: loans.loading || payments.loading,
    failed: loans.failed || payments.failed,
    retry: () => {
      loans.retry();
      payments.retry();
    },
    add: loans.add,
    edit: loans.edit,
    remove: loans.remove,
    pay: payments.add,
    removePayment: (id: string) => payments.remove([id]),
  };
}
