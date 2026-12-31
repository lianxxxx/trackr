import { en, type Copy } from "@/lib/copy/en";
import { fil } from "@/lib/copy/fil";

// The app in two languages. English is the default, and the choice is kept on
// this device. The landing page, the privacy page and the AI's own report stay
// in English.

export const LANGUAGES = { en, fil } satisfies Record<string, Copy>;
export type Language = keyof typeof LANGUAGES;

const KEY = "language";
const listeners = new Set<() => void>();
/** Used when the browser keeps nothing, as in some private windows. */
let spare: Language = "en";

export function getLanguage(): Language {
  if (typeof window === "undefined") return "en";
  try {
    return localStorage.getItem(KEY) === "fil" ? "fil" : spare;
  } catch {
    return spare;
  }
}

export function setLanguage(language: Language) {
  try {
    localStorage.setItem(KEY, language);
  } catch {
    spare = language;
  }
  listeners.forEach((tell) => tell());
}

/** Calls `tell` when the language changes, here or in another tab. */
export function onLanguage(tell: () => void) {
  listeners.add(tell);
  window.addEventListener("storage", tell);
  return () => {
    listeners.delete(tell);
    window.removeEventListener("storage", tell);
  };
}

/** The words right now, for what is not a component: messages and form rules. */
export const words = (): Copy => LANGUAGES[getLanguage()];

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
