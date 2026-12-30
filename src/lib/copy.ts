import { daysUntil, formatShortDate, weekdayOf } from "@/lib/dates";
import { formatPeso } from "@/lib/money";
import type { Home } from "@/lib/home";
import type { KayaBa } from "@/lib/kayaBa";
import type { Peligro } from "@/lib/peligro";
import type { PwedePa } from "@/lib/pwedePa";

// Every word of the v2 screens lives here, so it is easy to change.
// No jokes on errors, on delete, or when someone is out of money.

const araw = (n: number) => `${n} araw`;

export const WEEKDAYS = ["Linggo", "Lunes", "Martes", "Miyerkules", "Huwebes", "Biyernes", "Sabado"];
export const WEEKDAYS_SHORT = ["Lin", "Lun", "Mar", "Miy", "Huw", "Biy", "Sab"];
export const MONTHS = ["Enero", "Pebrero", "Marso", "Abril", "Mayo", "Hunyo", "Hulyo", "Agosto", "Setyembre", "Oktubre", "Nobyembre", "Disyembre"];

export const copy = {
  nav: {
    home: "Ngayon",
    list: "Listahan",
    bills: "Bills",
    utang: "Utang",
    more: "Iba pa",
    accounts: "Accounts",
    goals: "Goals",
    insights: "Insights",
    settings: "Settings",
    collapse: "Paliitin ang menu",
    skip: "Diretso sa laman",
  },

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

  /** Shown on payday until the pay is in the list. */
  paydayToday: "Sahod mo ngayon. Ilista na, gaya ng sahod 18000, para tumama ang number.",
  /** Big buys that the daily pace skips. */
  leftOut: (amount: number) =>
    `Hindi kasama sa takbo ng gastos ang ${formatPeso(amount)} na minsanang bili.`,

  setup: {
    title: {
      payday: "Magkano ang pwede mong gastusin ngayon?",
      accounts: "Aling pera ang panggastos mo?",
      date: "Tapos na ang petsang pinili mo.",
    },
    intro: {
      payday: "Dalawang tanong lang, tapos lalabas na ang number.",
      accounts: "Pumili ng kahit isa. Hindi kasama ang credit card.",
      date: "Hanggang kailan ang susunod?",
    },
    when: "Kailan ang sahod mo?",
    kinds: {
      "twice-monthly": "Dalawang beses sa isang buwan",
      monthly: "Buwanan",
      weekly: "Linggo-linggo",
      until: "Hindi pare-pareho",
    },
    day1: "Unang araw",
    day2: "Pangalawang araw",
    day: "Araw ng sahod",
    lastDay: "Katapusan",
    until: "Hanggang kailan dapat umabot ang pera?",
    money: "Magkano ang hawak mo ngayon?",
    moneyHint: "Ang pinanggagastos mo lang. Iwang blangko ang wala ka.",
    pick: "Alin ang pinanggagastos mo?",
    setAside: "Nakatabing ipon",
    setAsideHint: "Ang nasa mga account na ito na ayaw mong galawin.",
    submit: "Ipakita ang number",
    edit: "Sahod at ipon",
    editIntro: "Dito nakabase ang Pwede pa ngayon.",
    editLink: "Palitan ang sahod o ipon",
    save: "I-save",
    cancel: "Huwag na",
    names: { Cash: "Cash", GCash: "GCash", Bangko: "Bangko" },
  },

  kaya: {
    title: "Kaya ba?",
    label: "Ano ang gusto mong bilhin, at magkano?",
    placeholder: "2500 sapatos",
    answer(k: KayaBa): string {
      switch (k.answer) {
        case "today":
          return `Kaya. May ${formatPeso(k.leftToday)} ka pa para sa ngayon.`;
        case "yes":
          return `Kaya, pero ${formatPeso(Math.floor(k.perDay))} a day ka na lang hanggang sahod.`;
        case "tight":
          return k.perDay >= 1
            ? `Kaya, pero dikit. ${formatPeso(Math.floor(k.perDay))} a day ka na lang hanggang sahod.`
            : "Kaya, pero wala nang matitira hanggang sahod.";
        default:
          return `Di pa kaya. Kulang ng ${formatPeso(k.missing)}.`;
      }
    },
    buy: "Binili ko na",
    goal: "Gawing goal",
    thing: "Bibilhin",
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
          : `Sa takbo mo ngayon, mauubos ang pera mo sa ${formatShortDate(p.runsOut)}. Sahod mo ${sahod}.`;
      case "out":
        return `Wala nang pwedeng galawin hanggang ${sahod}.`;
      default:
        return "Kulang pa ang listahan para masabi kung aabot ka. Isang linggo pa.";
    }
  },

  /** The two sentences under the number, the more urgent one first. */
  underNumber({ pwede, peligro }: Home): [string, string] {
    const today = copy.pwede.line(pwede);
    const ahead = copy.peligro(peligro, pwede.end);
    return pwede.status === "ok" ? [ahead, today] : [today, ahead];
  },

  math: {
    open: "Paano nakuha?",
    lines(p: PwedePa): { label: string; value: string }[] {
      return [
        { label: "Pera mo ngayon", value: formatPeso(p.money) },
        ...(p.billsTotal > 0
          ? [{ label: "Bills bago sahod", value: `-${formatPeso(p.billsTotal)}` }]
          : []),
        ...(p.setAside > 0
          ? [{ label: "Nakatabing ipon", value: `-${formatPeso(p.setAside)}` }]
          : []),
        // Already short, so there is nothing to divide.
        ...(p.status === "short" ? [] : copy.math.share(p)),
      ];
    },
    share(p: PwedePa): { label: string; value: string }[] {
      return [
        ...(p.spentToday > 0
          ? [{ label: "Idagdag pabalik ang gastos ngayon", value: `+${formatPeso(p.spentToday)}` }]
          : []),
        { label: `Hatiin sa ${araw(p.daysLeft)}`, value: formatPeso(p.perDay) },
        ...(p.spentToday > 0
          ? [{ label: "Gastos ngayon", value: `-${formatPeso(p.spentToday)}` }]
          : []),
      ];
    },
    total(p: PwedePa): { label: string; value: string } {
      if (p.status === "short") return { label: "Kulang", value: formatPeso(p.shortBy) };
      if (p.status === "done-today" && p.overBy > 0) {
        return { label: "Lampas sa para sa ngayon", value: formatPeso(p.overBy) };
      }
      return { label: "Pwede pa ngayon", value: formatPeso(p.today) };
    },
  },

  add: {
    label: "Magdagdag ng gastos o pasok",
    placeholder: "140 milktea gcash",
    save: "Ilista",
    noAmount: "Lagyan ng presyo, gaya ng 140 milktea.",
    unsure: (amount: number) => `Tama ba ang ${formatPeso(amount)}?`,
    transfer: "Mukhang lipat ng pera ito, hindi gastos.",
    expense: "Gastos",
    income: "Pasok",
    flip: (now: string) => `${now}. Pindutin para palitan.`,
    account: "Account",
    noAccount: "Walang account ito, kaya hindi gagalaw ang number.",
    full: "Buong form",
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
    empty: "Wala pang nakalista. I-type sa ibaba ang una, gaya ng 65 kape.",
    more: "Ipakita pa",
    clear: "Alisin ang filter",
    select: "Pumili",
    add: "Buong form",
    filters: "Mga filter",
    type: "Uri",
    category: "Kategorya",
    account: "Account",
    actions: "Mga gagawin",
  },

  route: {
    title: "Mga hintuan",
    today: "Ngayon",
    payday: "Sahod",
    paydayOn: (date: string) => `Sahod ${formatShortDate(date)}`,
    out: "Ubos",
    outOn: (date: string) => `Ubos sa ${formatShortDate(date)}`,
    outLong: "Ubos ang pera",
    gap: araw,
    calendar: "Mula ngayon hanggang sahod",
  },

  /** How far a due date is. */
  due(date: string, today: string): string {
    const days = daysUntil(date, today);
    if (days === 0) return "Ngayon";
    if (days === 1) return "Bukas";
    if (days < 0) return `Lampas na ng ${araw(-days)}`;
    return `Sa ${araw(days)}`;
  },

  bills: {
    title: "Bills",
    add: "Dagdag bill",
    edit: "Ayusin ang bill",
    intro: "Itatabi ng Pwede pa ang pera para rito bago ang sahod.",
    empty: "Wala pang bill. Ilagay ang renta, kuryente, o internet para hindi ito magalaw.",
    late: "Lampas na",
    soon: "Bago ang sahod",
    later: "Pagkatapos ng sahod",
    name: "Pangalan",
    amount: "Halaga (₱)",
    due: "Susunod na bayaran",
    repeat: "Gaano kadalas?",
    repeats: { weekly: "Linggo-linggo", monthly: "Buwan-buwan", yearly: "Taon-taon" },
    from: "Saan binabayaran?",
    noAccount: "Walang account",
    paid: "Bayad na",
    payTitle: (title: string) => `Bayad na ang ${title}?`,
    payIntro: "Ililista ito bilang gastos, isang beses lang.",
    payDate: "Kailan binayaran?",
    done: (title: string) => `Bayad na ang ${title}.`,
    already: (title: string) => `Nailista na ang bayad sa ${title}.`,
    calendar: "Ilagay sa calendar",
    calendarHint: "Buksan ang file para magpaalala ang phone mo isang araw bago ang bayaran.",
    save: "I-save",
  },

  utang: {
    title: "Utang",
    toMe: "May utang sa iyo",
    iOwe: "Utang mo",
    add: "Dagdag utang",
    edit: "Ayusin ang utang",
    intro: "Hindi ito binibilang na gastos o pasok.",
    empty: "Walang utang. Sana all.",
    who: "Sino?",
    which: "Sino ang may utang?",
    ways: { owed_to_me: "Siya sa akin", i_owe: "Ako sa kanya" },
    amount: "Magkano? (₱)",
    date: "Kailan?",
    due: "Kailan ibabalik? (kung may usapan)",
    note: "Para saan? (kung gusto mo)",
    from: "Saan galing ang pera?",
    into: "Saan pumasok ang pera?",
    noAccount: "Ilista lang, huwag galawin ang balance",
    left: (left: number, amount: number) =>
      left === amount ? "" : `natitira sa ${formatPeso(amount)}`,
    since: (date: string) => `Mula ${formatShortDate(date)}`,
    pay: "May bayad",
    payTitle: (person: string) => `Bayad ni ${person}`,
    payMine: (person: string) => `Bayad mo kay ${person}`,
    payIntro: (left: number) => `${formatPeso(left)} pa ang natitira. Puwedeng paunti-unti.`,
    settled: "Bayad na lahat",
    history: "Mga bayad",
    removePayment: (amount: number) => `Burahin ang bayad na ${formatPeso(amount)}`,
    singil: "Singilin",
    singilIntro: "Ikaw ang magpapadala. Walang ipinapadala ang Trackr.",
    tones: { mahinhin: "Mahinhin", normal: "Normal", birthday: "Uy, birthday mo pala" },
    message: "Ang mensahe",
    copy: "Kopyahin",
    copied: "Nakopya.",
    copyFailed: "Hindi makopya. Piliin ang text at kopyahin.",
    share: "I-share",
  },

  lipat: {
    title: "Lipat pera",
    intro: "Hindi ito gastos o pasok. Ang fee lang ang gastos.",
    from: "Galing sa",
    to: "Papunta sa",
    pick: "Pumili",
    amount: "Magkano? (₱)",
    fee: "Fee (₱, kung meron)",
    date: "Kailan?",
    submit: "Ilipat",
    history: "Mga lipat",
    line: (from: string, to: string) => `${from} papuntang ${to}`,
    gone: "nabura nang account",
    withFee: (fee: number) => `${formatPeso(fee)} fee`,
    needTwo: "Kailangan ng dalawang account para makapaglipat.",
  },

  day(date: string, today: string, yesterday: string): string {
    if (date === today) return "Ngayon";
    if (date === yesterday) return "Kahapon";
    return `${WEEKDAYS[weekdayOf(date)]}, ${formatShortDate(date)}`;
  },

  demo: {
    mood: "Sitwasyon",
    join: "Gumawa ng sariling account",
    note: "Gawa-gawa ang data dito. Mawawala pag ni-refresh.",
    moods: { ayos: "Ayos", ingat: "Ingat", peligro: "Peligro", kulang: "Kulang" },
  },
};
