import { formatShortDate, weekdayOf } from "@/lib/dates";
import { formatPeso } from "@/lib/money";
import type { Peligro } from "@/lib/peligro";
import type { PwedePa } from "@/lib/pwedePa";

// Every word of the v2 screens lives here, so it is easy to change.
// No jokes on errors, on delete, or when someone is out of money.

const araw = (n: number) => `${n} araw`;

export const WEEKDAYS = ["Linggo", "Lunes", "Martes", "Miyerkules", "Huwebes", "Biyernes", "Sabado"];
export const WEEKDAYS_SHORT = ["Lin", "Lun", "Mar", "Miy", "Huw", "Biy", "Sab"];
export const MONTHS = ["Enero", "Pebrero", "Marso", "Abril", "Mayo", "Hunyo", "Hulyo", "Agosto", "Setyembre", "Oktubre", "Nobyembre", "Disyembre"];

export const copy = {
  nav: { home: "Ngayon", list: "Listahan" },

  pwede: {
    label: "Pwede pa ngayon",
    line(p: PwedePa): string {
      switch (p.status) {
        case "short":
          return `Kulang ng ${formatPeso(p.shortBy)} para sa bills at ipon bago ang sahod.`;
        case "empty":
          return "Nakalaan na ang lahat ng pera hanggang sahod.";
        case "done-today":
          return p.tomorrow === null
            ? "Nagastos na ang para sa ngayon. Bukas na ang sahod."
            : `Nagastos na ang para sa ngayon. Bukas, ${formatPeso(p.tomorrow)}.`;
        default:
          return `${araw(p.daysLeft)} bago ang sahod sa ${formatShortDate(p.end)}.`;
      }
    },
  },

  peligro(p: Peligro, end: string): string {
    const sahod = formatShortDate(end);
    switch (p.status) {
      case "safe":
        return "Sa takbo mo ngayon, aabot ka hanggang sahod.";
      case "watch":
      case "danger":
        return p.pace === null
          ? `Kulang ang pera para sa bills sa ${formatShortDate(p.runsOut)}. Sahod mo ${sahod}.`
          : `Sa takbo mo ngayon, ubos ka sa ${formatShortDate(p.runsOut)}. Sahod mo ${sahod}.`;
      case "out":
        return `Wala nang pwedeng galawin hanggang ${sahod}.`;
      default:
        return "Kulang pa ang listahan para masabi kung aabot ka. Isang linggo pa.";
    }
  },

  math: {
    open: "Paano nakuha?",
    lines(p: PwedePa): { label: string; value: string }[] {
      return [
        { label: "Pera mo ngayon", value: formatPeso(p.money) },
        { label: "Bills bago sahod", value: `-${formatPeso(p.billsTotal)}` },
        { label: "Nakatabing ipon", value: `-${formatPeso(p.setAside)}` },
        ...(p.spentToday > 0
          ? [{ label: "Ibalik ang gastos ngayon", value: `+${formatPeso(p.spentToday)}` }]
          : []),
        { label: `Hatiin sa ${araw(p.daysLeft)}`, value: formatPeso(p.perDay) },
        ...(p.spentToday > 0
          ? [{ label: "Gastos ngayon", value: `-${formatPeso(p.spentToday)}` }]
          : []),
      ];
    },
    total: "Pwede pa ngayon",
  },

  add: {
    label: "Magdagdag ng gastos o pasok",
    placeholder: "140 milktea gcash",
    save: "Ilista",
    noAmount: "Lagyan ng presyo, gaya ng 140 milktea.",
    unsure: (amount: number) => `Tama ba ang ${formatPeso(amount)}?`,
    transfer: "Mukhang lipat ng pera ito. Kung oo, huwag munang ilista bilang gastos.",
    expense: "Gastos",
    income: "Pasok",
    flip: (now: string) => `${now}. Pindutin para palitan.`,
    account: "Account",
    noTitle: { expense: "Gastos", income: "Pasok" },
    saved: (title: string, amount: number) => `Nailista: ${title}, ${formatPeso(amount)}.`,
    undo: "Ibalik",
    undone: "Ibinalik.",
  },

  list: {
    title: "Listahan",
    recent: "Huling nilista",
    all: "Buong listahan",
    search: "Hanapin",
    spent: (amount: number) => (amount > 0 ? `${formatPeso(amount)} gastos` : "Walang gastos"),
    none: "Walang tumugma. Subukan ang ibang salita.",
  },

  day(date: string, today: string, yesterday: string): string {
    if (date === today) return "Ngayon";
    if (date === yesterday) return "Kahapon";
    return `${WEEKDAYS[weekdayOf(date)]}, ${formatShortDate(date)}`;
  },

  demo: {
    note: "Gawa-gawa ang data dito. Mawawala pag ni-refresh.",
    moods: { ayos: "Ayos", ingat: "Ingat", peligro: "Peligro", kulang: "Kulang" },
  },
};
