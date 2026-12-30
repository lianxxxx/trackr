import { dateNear, daysUntil, formatShortDate, weekdayOf } from "@/lib/dates";
import { formatPeso } from "@/lib/money";
import type { Home } from "@/lib/home";
import type { KayaBa } from "@/lib/kayaBa";
import type { Peligro } from "@/lib/peligro";
import type { PwedePa } from "@/lib/pwedePa";

// Every word of the v2 screens lives here, so it is easy to change.
// No jokes on errors, on delete, or when someone is out of money.

/** Someone without a fixed payday picked a date instead. */
const hanggang = (until: string | null) =>
  until ? `hanggang ${formatShortDate(until)}` : "hanggang sahod";
const araw = (n: number) => `${n} araw`;

export const WEEKDAYS = ["Linggo", "Lunes", "Martes", "Miyerkules", "Huwebes", "Biyernes", "Sabado"];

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
    line(p: PwedePa, until: string | null = null): string {
      switch (p.status) {
        case "short":
          return `Kulang ng ${formatPeso(p.shortBy)} para sa bills at ipon ${until ? hanggang(until) : "bago ang sahod"}.`;
        case "empty":
          return `Nakalaan na ang lahat ng pera ${hanggang(until)}.`;
        case "done-today":
          return p.tomorrow === null
            ? `Nagastos na ang para sa ngayon. ${until ? "Huling araw na ito ng petsang pinili mo." : "Bukas na ang sahod."}`
            : `Nagastos na ang para sa ngayon. Bukas, ${formatPeso(p.tomorrow)}.`;
        default:
          if (until) return `${araw(p.daysLeft)} pa, ${hanggang(until)}.`;
          return `${araw(p.daysLeft)} bago ang sahod sa ${formatShortDate(p.end)}.`;
      }
    },
  },

  /** Shown on payday until the pay is in the list. */
  paydayToday: 
    "Sahod mo ngayon. Kung wala pa ito sa balance mo, ilista na, gaya ng sahod 18000.",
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
    from: (account: string) => `Ibabawas sa ${account}.`,
    answer(k: KayaBa, until: string | null = null): string {
      switch (k.answer) {
        case "today":
          return `Kaya. May ${formatPeso(k.leftToday)} ka pa para sa ngayon.`;
        case "yes":
          return `Kaya, pero ${formatPeso(Math.floor(k.perDay))} a day ka na lang ${hanggang(until)}.`;
        case "tight":
          return k.perDay >= 1
            ? `Kaya, pero dikit. ${formatPeso(Math.floor(k.perDay))} a day ka na lang ${hanggang(until)}.`
            : `Kaya, pero wala nang matitira ${hanggang(until)}.`;
        default:
          return `Di pa kaya. Kulang ng ${formatPeso(k.missing)}.`;
      }
    },
    buy: "Binili ko na",
    goal: "Gawing goal",
    thing: "Bibilhin",
  },

  peligro(p: Peligro, end: string, until: string | null = null): string {
    const sahod = formatShortDate(end);
    const need = until ? `Kailangang umabot ${hanggang(until)}.` : `Sahod mo ${sahod}.`;
    switch (p.status) {
      case "safe":
        return `Sa takbo mo ngayon, aabot ka ${hanggang(until)}.`;
      case "watch":
      case "danger":
        return p.pace === null
          ? `Kulang ang pera para sa bills sa ${formatShortDate(p.runsOut)}. ${need}`
          : `Sa takbo mo ngayon, mauubos ang pera mo sa ${formatShortDate(p.runsOut)}. ${need}`;
      case "out":
        return `Wala nang pwedeng galawin hanggang ${until ? formatShortDate(until) : sahod}.`;
      default:
        return "Kulang pa ang listahan para masabi kung aabot ka. Isang linggo pa.";
    }
  },

  /** The two sentences under the number, the more urgent one first. */
  underNumber({ pwede, peligro, until }: Home): [string, string] {
    const today = copy.pwede.line(pwede, until);
    const ahead = copy.peligro(peligro, pwede.end, until);
    return pwede.status === "ok" ? [ahead, today] : [today, ahead];
  },

  math: {
    open: "Paano nakuha?",
    lines(p: PwedePa, until: string | null = null): { label: string; value: string }[] {
      return [
        { label: "Pera mo ngayon", value: formatPeso(p.money) },
        ...(p.billsTotal > 0
          ? [{ label: until ? `Bills ${hanggang(until)}` : "Bills bago sahod", value: `-${formatPeso(p.billsTotal)}` }]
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
    notCounted: (account: string) =>
      `Hindi kasama ang ${account} sa panggastos mo, kaya hindi gagalaw ang number.`,
    wait: "Saglit lang, kinukuha pa ang accounts mo.",
    noAccounts: "Hindi makuha ang accounts mo. Tingnan ang internet, tapos subukan ulit.",
    failed: (title: string, amount: number) => `Hindi na-save: ${title}, ${formatPeso(amount)}.`,
    retry: "Ulitin",
    drop: "Huwag na",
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
    until: (date: string) => `Hanggang ${formatShortDate(date)}`,
    out: "Ubos",
    outOn: (date: string) => `Ubos sa ${formatShortDate(date)}`,
    outLong: "Ubos ang pera",
    gap: araw,
    calendar: (until: string | null) => `Mula ngayon ${hanggang(until)}`,
  },

  /** How far a due date is. */
  due(date: string, today: string): string {
    const days = daysUntil(date, today);
    if (days === 0) return "Ngayon";
    if (days === 1) return "Bukas";
    if (days < 0) return `Lampas na ng ${araw(-days)}`;
    return `${araw(days)} pa`;
  },

  offline: {
    none: "Walang signal. Huling nakuha ang nakikita mo. Puwede ka pa ring maglista.",
    waiting: (n: number) =>
      `${n} entry ang hindi pa naipapadala. Nakatago dito sa phone, kusang ipapadala pag may signal.`,
    notKept: (n: number) =>
      `${n} entry ang hindi pa naipapadala. Hindi ito maitago ng browser na ito, kaya huwag munang isara ang Trackr.`,
    old: "Hindi makuha ang bago ngayon. Huling nakuha ang nakikita mo.",
    unsent: "Hindi pa naipapadala",
    send: "Ipadala",
  },

  form: {
    required: "Kailangan ito.",
    amount: "Maglagay ng halagang higit sa 0.",
    tooBig: "Masyadong malaki ang halaga.",
    tooLong: (max: number) => `Hanggang ${max} letra lang.`,
    date: "Pumili ng petsa.",
    account: "Pumili ng account.",
    sameAccount: "Pumili ng ibang account.",
    fee: "0 o higit pa.",
    onlyLeft: (left: number) => `${formatPeso(left)} na lang ang natitira.`,
    cancel: "Huwag na",
    saving: "Sine-save...",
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
    after: "Pagkatapos nito",
    next: "Susunod",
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
    said: { added: "Nailista ang bill.", updated: "Na-save ang bill.", deleted: "Nabura ang bill." },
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
    left: (amount: number) => `natitira sa ${formatPeso(amount)}`,
    since: (date: string, today: string) => `Mula ${dateNear(date, today)}`,
    pay: "May bayad",
    payBack: "Nagbayad ako",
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
    said: { added: "Nailista ang utang.", updated: "Na-save ang utang.", deleted: "Nabura ang utang." },
    paymentSaid: { added: "Nailista ang bayad.", updated: "Na-save ang bayad.", deleted: "Nabura ang bayad." },
  },

  insights: {
    title: "Saan napunta?",
    spent: "Lahat ng gastos",
    previous: "Nakaraang buwan",
    next: "Susunod na buwan",
    /** The current month is compared up to the same day of the month before. */
    compare(total: number, before: number, last: string, current: boolean): string {
      const when = current ? `hanggang sa parehong araw noong ${last}` : `noong ${last}`;
      if (before === 0) return `Walang nakalistang gastos ${when}.`;
      const gap = Math.abs(Math.round((total - before) * 100) / 100);
      if (gap === 0) return `Kapareho ${when}.`;
      return `${total > before ? "Mas mataas" : "Mas mababa"} ng ${formatPeso(gap)} kaysa ${when}.`;
    },
    lastMonth: (before: number, current: boolean) =>
      `${formatPeso(before)} ${current ? "sa parehong araw " : ""}noong isang buwan`,
    months: "Buwan-buwan",
    inOut: (income: number, expenses: number) =>
      `${formatPeso(income)} pasok, ${formatPeso(expenses)} gastos`,
    left: "Natira",
    short: "Lampas",
    empty: "Wala pang nakalista. Magdagdag muna ng gastos sa ibaba.",
    demo: "Sa sariling account, may AI din na babasa ng buwan mo. Kabuuan lang ng bawat kategorya ang nakikita nito.",
  },

  resibo: {
    title: "Resibo ng buwan",
    intro: "Picture na puwedeng i-save o ipakita. Hindi ito ipinapadala ng Trackr.",
    open: "Gawing resibo",
    show: "Ipakita ang halaga",
    showHint: "Nakatago ito. Percent lang ang lalabas.",
    save: "I-save",
    share: "I-share",
    failed: "Hindi nagawa ang picture. Subukan ulit.",
    total: "Total",
    soFar: (from: string, to: string) => `${from} hanggang ${to}`,
    times: (n: number) => (n === 1 ? "isang beses" : `${n} beses`),
    count: (n: number) => `${n === 1 ? "Isang" : n} beses naglabas ng pera`,
    busiest: (day: number) => `Pinakamaraming bili tuwing ${WEEKDAYS[day]}`,
    /** Two names for each category. They take turns every month. */
    items: {
      Food: ["Busog, salamat", "Kain muna bago lahat"],
      Transport: ["Lakad sana, kaso init", "Bayad po, makikiabot"],
      Shopping: ["Deserve ko 'to", "Tiningnan lang dapat"],
      Bills: ["Adulting fee", "Ilaw ng tahanan, literal"],
      Health: ["Alaga sa sarili", "Katawan muna"],
      Entertainment: ["Pangtanggal ng pagod", "Konting saya naman"],
      Other: ["Kung ano-ano", "Basta, meron"],
    },
    thanks: ["Salamat po, naitawid mo ulit!", "Balik po kayo sa sahod."],
    /** When the money is out. */
    plainThanks: ["Salamat."],
    fine: "Hindi ito opisyal na resibo.",
    made: "trackr.leyanne.com",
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
    said: { added: "Nailipat na.", updated: "Na-save ang lipat.", deleted: "Nabura ang lipat." },
    line: (from: string, to: string) => `${from} papuntang ${to}`,
    gone: "nabura nang account",
    withFee: (fee: number) => `${formatPeso(fee)} fee`,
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
