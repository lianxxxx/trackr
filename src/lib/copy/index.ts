import { en } from "@/lib/copy/en";

/** The old way in, until every screen uses useCopy(). */
export const copy = {
  ...en,
  setup: { ...en.setup, names: { Cash: "Cash", GCash: "GCash", Bank: "Bank" } },
  bills: { ...en.bills, said: { added: "Bill added.", updated: "Bill saved.", deleted: "Bill deleted." } },
  utang: {
    ...en.utang,
    said: { added: "Debt added.", updated: "Debt saved.", deleted: "Debt deleted." },
    paymentSaid: { added: "Payment added.", updated: "Payment saved.", deleted: "Payment deleted." },
  },
  lipat: { ...en.lipat, said: { added: "Money moved.", updated: "Transfer saved.", deleted: "Transfer deleted." } },
} as const;
export const WEEKDAYS = en.weekdays;
