import type { Copy } from "@/lib/copy/en";
import { dateNear, daysUntil, formatShortDate, weekdayOf } from "@/lib/dates";
import { formatPeso } from "@/lib/money";
import type { Home } from "@/lib/home";
import type { KayaBa } from "@/lib/kayaBa";
import type { Peligro } from "@/lib/peligro";
import type { PwedePa } from "@/lib/pwedePa";

// The words of the app in Filipino, the way people really say it: Taglish, with
// "income", "bills" and "account" left as they are. No deep Tagalog.
// No jokes on errors, on delete, or when someone is out of money.

/** Someone without a fixed payday picked a date instead. */
const hanggang = (until: string | null) =>
  until ? `hanggang ${formatShortDate(until)}` : "hanggang sahod";
const araw = (n: number) => `${n} araw`;
const entries = (n: number) => `${n} entry ang hindi pa napapadala.`;
const accounts = (n: number) => `${n} account${n === 1 ? "" : "s"}`;

const weekdays = ["Linggo", "Lunes", "Martes", "Miyerkules", "Huwebes", "Biyernes", "Sabado"];

export const fil: Copy = {
  weekdays,

  nav: {
    home: "Dashboard",
    list: "Listahan",
    bills: "Bills",
    utang: "Utang",
    more: "Iba pa",
    accounts: "Accounts",
    goals: "Goals",
    insights: "AI Insights",
    settings: "Settings",
    collapse: "Paliitin",
    skip: "Laktawan ang menu",
  },

  pwede: {
    label: "Pwede pa ngayon",
    line(p: PwedePa, until: string | null = null): string {
      switch (p.status) {
        case "short":
          return `Kulang ka ng ${formatPeso(p.shortBy)} para sa bills at ipon ${until ? hanggang(until) : "bago ang sahod"}.`;
        case "empty":
          return `Nakalaan na ang lahat ng pera mo ${hanggang(until)}.`;
        case "done-today":
          return p.tomorrow === null
            ? `Ubos na ang budget mo ngayong araw. ${until ? "Ito na ang huling araw na pinili mo." : "Bukas na ang sahod."}`
            : `Ubos na ang budget mo ngayong araw. Bukas, may ${formatPeso(p.tomorrow)} ka ulit.`;
        default:
          if (until) return `${araw(p.daysLeft)} pa, ${hanggang(until)}.`;
          return `${araw(p.daysLeft)} pa bago ang sahod sa ${formatShortDate(p.end)}.`;
      }
    },
  },

  paydayToday:
    "Sahod mo na ngayon! Kung wala pa ito sa balance mo, ilista mo na, gaya ng sahod 18000.",
  leftOut: (amount: number) =>
    `Hindi sinama sa araw-araw mong gastos ang ${formatPeso(amount)} na minsanang bili.`,

  setup: {
    title: {
      payday: "Magkano ang pwede mong gastusin ngayon?",
      accounts: "Aling pera ang panggastos mo?",
      date: "Tapos na ang petsang pinili mo.",
    },
    intro: {
      payday: "Dalawang tanong lang, tapos makikita mo na.",
      accounts: "Pumili ng kahit isa. Hindi kasama ang credit card.",
      date: "Hanggang kailan ang susunod?",
    },
    when: "Kailan ang sahod mo?",
    kinds: {
      "twice-monthly": "Dalawang beses sa isang buwan",
      monthly: "Isang beses sa isang buwan",
      weekly: "Linggo-linggo",
      until: "Paiba-iba",
    },
    day1: "Unang sahod",
    day2: "Pangalawang sahod",
    day: "Araw ng sahod",
    lastDay: "Katapusan",
    until: "Hanggang kailan dapat umabot ang pera mo?",
    money: "Magkano ang pera mo ngayon?",
    moneyHint: "Yung panggastos mo lang. Iwang blangko ang wala ka.",
    pick: "Alin dito ang panggastos mo?",
    setAside: "Ipon na hindi gagalawin",
    setAsideHint: "Pera sa mga account na ito na ayaw mong magastos.",
    submit: "Ipakita kung magkano",
    edit: "Sahod at ipon",
    editIntro: "Dito nakabase ang Pwede pa ngayon.",
    editLink: "Palitan ang sahod o ipon",
    save: "I-save",
  },

  kaya: {
    title: "Kaya ba?",
    label: "Ano ang gusto mong bilhin, at magkano?",
    placeholder: "2500 sapatos",
    from: (account: string) => `Ibabawas ito sa ${account}.`,
    answer(k: KayaBa, until: string | null = null): string {
      const perDay = formatPeso(Math.floor("perDay" in k ? k.perDay : 0));
      switch (k.answer) {
        case "today":
          return `Kaya! May ${formatPeso(k.leftToday)} ka pa para sa ngayon.`;
        case "yes":
          return `Kaya, pero ${perDay} a day ka na lang ${hanggang(until)}.`;
        case "tight":
          return k.perDay >= 1
            ? `Kaya, pero gipit. ${perDay} a day ka na lang ${hanggang(until)}.`
            : `Kaya, pero wala nang matitira ${hanggang(until)}.`;
        default:
          return `Hindi pa kaya. Kulang ka ng ${formatPeso(k.missing)}.`;
      }
    },
    buy: "Binili ko na",
    goal: "Pag-ipunan",
    thing: "Gustong bilhin",
  },

  peligro(p: Peligro, end: string, until: string | null = null): string {
    const sahod = formatShortDate(end);
    const need = until ? `Kailangang umabot ito ${hanggang(until)}.` : `Sa ${sahod} pa ang sahod mo.`;
    switch (p.status) {
      case "safe":
        return `Sa gastos mo ngayon, aabot ang pera mo ${hanggang(until)}.`;
      case "watch":
      case "danger":
        return p.pace === null
          ? `Kulang ang pera mo para sa bills sa ${formatShortDate(p.runsOut)}. ${need}`
          : `Sa gastos mo ngayon, mauubos ang pera mo sa ${formatShortDate(p.runsOut)}. ${need}`;
      case "out":
        return `Wala nang pwedeng gastusin hanggang ${until ? formatShortDate(until) : sahod}.`;
      default:
        return "Konti pa ang nakalista para masabi kung aabot ang pera mo. Mga isang linggo pa.";
    }
  },

  underNumber({ pwede, peligro, until }: Home): [string, string] {
    const today = fil.pwede.line(pwede, until);
    const ahead = fil.peligro(peligro, pwede.end, until);
    return pwede.status === "ok" ? [ahead, today] : [today, ahead];
  },

  math: {
    open: "Paano nakuha ito?",
    lines(p: PwedePa, until: string | null = null): { label: string; value: string }[] {
      return [
        { label: "Pera mo ngayon", value: formatPeso(p.money) },
        ...(p.billsTotal > 0
          ? [{ label: until ? `Bills ${hanggang(until)}` : "Bills bago ang sahod", value: `-${formatPeso(p.billsTotal)}` }]
          : []),
        ...(p.setAside > 0
          ? [{ label: "Ipon na hindi gagalawin", value: `-${formatPeso(p.setAside)}` }]
          : []),
        // Already short, so there is nothing to divide.
        ...(p.status === "short" ? [] : fil.math.share(p)),
      ];
    },
    share(p: PwedePa): { label: string; value: string }[] {
      return [
        ...(p.spentToday > 0
          ? [{ label: "Ibalik muna ang nagastos ngayon", value: `+${formatPeso(p.spentToday)}` }]
          : []),
        { label: `Hinati sa ${araw(p.daysLeft)}`, value: formatPeso(p.perDay) },
        ...(p.spentToday > 0
          ? [{ label: "Nagastos ngayon", value: `-${formatPeso(p.spentToday)}` }]
          : []),
      ];
    },
    total(p: PwedePa): { label: string; value: string } {
      if (p.status === "short") return { label: "Kulang", value: formatPeso(p.shortBy) };
      if (p.status === "done-today" && p.overBy > 0) {
        return { label: "Sobra sa budget ngayon", value: formatPeso(p.overBy) };
      }
      return { label: "Pwede pa ngayon", value: formatPeso(p.today) };
    },
  },

  add: {
    label: "Mabilis na lista",
    placeholder: "140 milktea gcash",
    save: "Ilista",
    noAmount: "Lagyan ng presyo, gaya ng 140 milktea.",
    unsure: (amount: number) => `Tama ba ang ${formatPeso(amount)}?`,
    transfer: "Mukhang lipat ng pera ito, hindi gastos.",
    expense: "Gastos",
    income: "Income",
    flip: (now: string) => `${now}. Pindutin para palitan.`,
    account: "Account",
    noAccount: "Walang napiling account, kaya hindi magbabago ang pwede mong gastusin.",
    notCounted: (account: string) =>
      `Hindi panggastos ang ${account}, kaya hindi magbabago ang pwede mong gastusin.`,
    wait: "Sandali lang, nilo-load pa ang accounts mo.",
    noAccounts: "Hindi ma-load ang accounts mo. I-check ang internet, tapos subukan ulit.",
    failed: (title: string, amount: number) => `Hindi na-save: ${title}, ${formatPeso(amount)}.`,
    retry: "Ulitin",
    drop: "Huwag na",
    full: "Buong form",
    noTitle: { expense: "Gastos", income: "Income" },
    saved: (title: string, amount: number) => `Nalista na: ${title}, ${formatPeso(amount)}.`,
    undo: "I-undo",
    undone: "Na-undo na.",
  },

  list: {
    title: "Listahan",
    intro: "Bawat pisong pumasok at lumabas.",
    recent: "Mga huling nilista",
    all: "Tingnan lahat",
    search: "Maghanap sa listahan",
    none: "Walang lumabas. Subukan ang ibang salita o filter.",
    empty: "Wala ka pang nalilista. I-type sa ibaba ang una mo, gaya ng 65 kape.",
    range: (first: number, last: number, all: number) => `${first} hanggang ${last} sa ${all}`,
    previous: "Nakaraang page",
    next: "Susunod na page",
    more: "Ipakita pa",
    clear: "Alisin ang filters",
    select: "Pumili",
    type: "Type",
    category: "Category",
    account: "Account",
    accountFilter: "I-filter ayon sa account",
  },

  route: {
    payday: "Sahod",
    paydayOn: (date: string) => `Sahod sa ${formatShortDate(date)}`,
    until: (date: string) => `Hanggang ${formatShortDate(date)}`,
    outOn: (date: string) => `Ubos sa ${formatShortDate(date)}`,
    calendar: (until: string | null) => `Mula ngayon ${hanggang(until)}`,
    outLong: "Ubos na ang pera",
  },

  day(date: string, today: string, yesterday: string): string {
    if (date === today) return "Ngayon";
    if (date === yesterday) return "Kahapon";
    return `${weekdays[weekdayOf(date)]}, ${formatShortDate(date)}`;
  },

  due(date: string, today: string): string {
    const days = daysUntil(date, today);
    if (days === 0) return "Ngayon";
    if (days === 1) return "Bukas";
    if (days < 0) return `Late na ng ${araw(-days)}`;
    return `${araw(days)} pa`;
  },

  offline: {
    none: "Walang signal. Yung huling na-save ang nakikita mo. Pwede ka pa ring maglista.",
    waiting: (n: number) =>
      `${entries(n)} Naka-save muna dito, at kusang mapapadala pag may signal na.`,
    notKept: (n: number) =>
      `${entries(n)} Hindi ito kayang i-save ng browser na ito, kaya huwag munang isara ang Trackr.`,
    old: "Hindi makuha ang pinakabago. Yung huling na-save ang nakikita mo.",
    unsent: "Hindi pa napapadala",
    send: "Ipadala na",
  },

  form: {
    required: "Kailangan ito.",
    amount: "Maglagay ng halagang higit sa 0.",
    tooBig: "Masyadong malaki ang halaga.",
    tooLong: (max: number) => `Hanggang ${max} characters lang.`,
    date: "Pumili ng petsa.",
    day: "Pumili ng araw.",
    otherDay: "Pumili ng ibang araw.",
    fromToday: "Pumili ng petsa mula ngayon.",
    unreadable: "Maglagay ng tamang halaga.",
    atLeastOne: "Maglagay ng kahit isa.",
    account: "Pumili ng account.",
    sameAccount: "Pumili ng ibang account.",
    fee: "Maglagay ng 0 o higit pa.",
    onlyLeft: (left: number) => `${formatPeso(left)} na lang ang natitira.`,
    needs: {
      title: "Lagyan ng pangalan.",
      category: "Lagyan ng category.",
      accountName: "Lagyan ng pangalan ang account.",
      goalTitle: "Lagyan ng pangalan ang goal.",
      name: "Ilagay ang pangalan mo.",
      email: "Ilagay ang email mo.",
      password: "Ilagay ang password mo.",
    },
    balance: "Ilagay ang balance ngayon.",
    target: "Maglagay ng target na higit sa 0.",
    targetDate: "Pumili ng target date.",
    overTarget: "Hindi pwedeng mas malaki sa target.",
    email: "Maglagay ng tamang email, gaya ng name@example.com.",
    shortPassword: "Dapat hindi bababa sa 8 characters.",
    longPassword: "Hanggang 72 characters lang.",
    noMatch: "Hindi magkapareho ang password.",
    currentPassword: "Ilagay ang password mo ngayon.",
    yourPassword: "Ilagay ang password mo.",
    cancel: "Cancel",
    saving: "Sine-save...",
  },

  bills: {
    title: "Bills",
    subtitle: "Ano ang babayaran, at kailan.",
    add: "Magdagdag ng bill",
    edit: "I-edit ang bill",
    intro: "Itatabi ng Trackr ang pera para dito bago ang sahod.",
    empty: "Wala ka pang bill. Ilagay ang renta, kuryente o internet para hindi mo magastos ang pambayad.",
    failed: "Hindi ma-load ang bills mo",
    delete: "Burahin ang bill?",
    deleteHint: "Nasa listahan pa rin ang mga dati nitong bayad.",
    late: "Late na",
    soon: "Bago ang sahod",
    later: "Pagkatapos ng sahod",
    after: "Pagkatapos nito",
    next: "Mga susunod",
    name: "Pangalan ng bill",
    amount: "Magkano (₱)",
    due: "Susunod na due date",
    repeat: "Gaano kadalas?",
    repeats: { weekly: "Linggo-linggo", monthly: "Buwan-buwan", yearly: "Taon-taon" },
    from: "Saan binabayaran?",
    noAccount: "Walang account",
    paid: "Bayad na",
    payTitle: (title: string) => `Bayad na ang ${title}?`,
    payIntro: "Ililista ito bilang gastos, isang beses lang.",
    payDate: "Kailan mo binayaran?",
    done: (title: string) => `Bayad na ang ${title}.`,
    already: (title: string) => `Nakalista na ang bayad mo sa ${title}.`,
    calendar: "Ilagay sa calendar",
    calendarHint: "Buksan ang file at ire-remind ka ng phone mo isang araw bago ang bawat bill.",
    save: "I-save",
  },

  utang: {
    title: "Utang",
    subtitle: "Sino ang may utang kanino. Hindi binibilang na income o gastos.",
    toMe: "May utang sa iyo",
    iOwe: "Utang mo",
    add: "Magdagdag ng utang",
    edit: "I-edit ang utang",
    intro: "Hindi ito binibilang na income o gastos.",
    empty: "Walang utang. Sana all.",
    who: "Sino?",
    which: "Sino ang may utang?",
    ways: { owed_to_me: "Siya sa akin", i_owe: "Ako sa kanya" },
    amount: "Magkano? (₱)",
    date: "Kailan?",
    due: "Kailan babayaran? (optional)",
    note: "Para saan? (optional)",
    from: "Saang account galing?",
    into: "Saang account pumasok?",
    noAccount: "Ilista lang, huwag galawin ang balance",
    left: (amount: number) => `ang natitira sa ${formatPeso(amount)}`,
    since: (date: string, today: string) => `Mula ${dateNear(date, today)}`,
    pay: "Nagbayad siya",
    payBack: "Nagbayad ako",
    payTitle: (person: string) => `Bayad ni ${person}`,
    payMine: (person: string) => `Bayad mo kay ${person}`,
    payIntro: (left: number) => `${formatPeso(left)} pa ang natitira. Pwedeng paunti-unti.`,
    settled: "Bayad na lahat",
    history: "Mga bayad",
    removePayment: (amount: number) => `Burahin ang bayad na ${formatPeso(amount)}`,
    singil: "Singilin",
    remaining: (money: string) => `natitirang ${money}`,
    messages: {
      mahinhin: (person: string, money: string, since: string) =>
        `Hi ${person}, kumusta? Pasensya na sa abala. Kapag kaya mo na, baka pwede nang maibalik yung ${money} mula noong ${since}. Walang pressure, salamat!`,
      normal: (person: string, money: string, since: string) =>
        `Hi ${person}! Remind ko lang yung ${money} mula noong ${since}. Kailan mo kaya maibabalik? Salamat!`,
      birthday: (person: string, money: string, since: string) =>
        `Uy ${person}, birthday mo pala! Hindi pa? Sige, advance na lang. Naalala ko tuloy yung ${money} mula noong ${since}. Ibalik mo na lang pag may pang-cake na tayo. 😄`,
    },
    failed: "Hindi ma-load ang listahan ng utang",
    mood: "Mood",
    delete: "Burahin ang utang?",
    deleteHint: (person: string) =>
      `Mabubura ang utang ninyo ni ${person} pati ang mga bayad, at babalik sa dati ang balance ng accounts.`,
    deletePayment: "Burahin ang bayad?",
    deletePaymentHint: "Mabibilang ulit ito na hindi pa bayad, at babalik sa dati ang balance ng account.",
    singilIntro: "Ikaw ang magse-send. Walang sine-send ang Trackr.",
    tones: { mahinhin: "Malumanay", normal: "Normal", birthday: "Uy, birthday mo pala" },
    message: "Message",
    copy: "Kopyahin",
    copied: "Nakopya na.",
    copyFailed: "Hindi makopya. I-select ang text at kopyahin.",
    share: "I-share",
  },

  insights: {
    title: "Insights",
    subtitle: "Saan napunta ang pera mo?",
    spent: "Lahat ng nagastos",
    previous: "Nakaraang buwan",
    next: "Susunod na buwan",
    compare(total: number, before: number, last: string, current: boolean): string {
      const when = current ? `hanggang sa ganitong araw noong ${last}` : `noong ${last}`;
      if (before === 0) return `Walang nakalistang gastos ${when}.`;
      const gap = Math.abs(Math.round((total - before) * 100) / 100);
      if (gap === 0) return `Kapareho lang ${when}.`;
      return `${total > before ? "Mas malaki" : "Mas maliit"} ng ${formatPeso(gap)} kaysa ${when}.`;
    },
    lastMonth: (before: number, current: boolean) =>
      `${formatPeso(before)} ${current ? "hanggang sa ganitong araw " : ""}noong nakaraang buwan`,
    months: "Bawat buwan",
    inOut: (income: number, expenses: number) =>
      `${formatPeso(income)} pumasok, ${formatPeso(expenses)} lumabas`,
    left: "Natira",
    short: "Kulang",
    empty: "Wala pang nakalista. Maglista muna ng gastos sa ibaba.",
    demo: "Pag may sarili ka nang account, pwede ring basahin ng AI ang buwan mo. Total lang ng bawat category ang nakikita nito.",
  },

  resibo: {
    title: "Resibo ng buwan",
    intro: "Picture na pwede mong i-save o ipakita. Hindi ito sine-send ng Trackr kahit saan.",
    open: "Gawing resibo",
    show: "Ipakita ang mga halaga",
    showHint: "Nakatago muna. Percent lang ang makikita.",
    save: "I-save",
    share: "I-share",
    failed: "Hindi nagawa ang picture. Subukan ulit.",
    total: "Total",
    soFar: (from: string, to: string) => `${from} hanggang ${to}`,
    times: (n: number) => (n === 1 ? "isang beses" : `${n} beses`),
    count: (n: number) => `${n === 1 ? "Isang" : n} beses kang gumastos`,
    busiest: (day: number) => `Pinakamadalas kang bumili tuwing ${weekdays[day]}`,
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
    plainThanks: ["Salamat."],
    fine: "Hindi ito opisyal na resibo.",
    made: "trackr.leyanne.com",
  },

  lipat: {
    title: "Lipat pera",
    intro: "Hindi ito income o gastos. Yung fee lang ang gastos.",
    from: "Galing sa",
    to: "Papunta sa",
    pick: "Pumili",
    amount: "Magkano? (₱)",
    fee: "Fee (₱, kung meron)",
    date: "Kailan?",
    submit: "Ilipat",
    history: "Mga nilipat",
    failed: "Hindi ma-load ang mga nilipat mo",
    deleteOne: (line: string, amount: string) => `Burahin: ${line}, ${amount}`,
    delete: "Burahin ang lipat?",
    deleteHint: "Babalik ang pera kung saan ito galing, at mawawala ang fee sa listahan mo.",
    line: (from: string, to: string) => `${from} papuntang ${to}`,
    gone: "nabura nang account",
    withFee: (fee: number) => `${formatPeso(fee)} fee`,
  },

  demo: {
    mood: "Sitwasyon",
    join: "Gumawa ng sariling account",
    note: "Gawa-gawa lang ang data dito. Mawawala pag ni-refresh mo.",
    moods: { ayos: "Ayos lang", ingat: "Ingat na", peligro: "Peligro", kulang: "Kulang" },
  },

  ui: {
    loading: "Naglo-load",
    edit: "I-edit",
    delete: "Burahin",
    actions: (name: string) => `Mga pwedeng gawin sa ${name}`,
    wait: "Sandali lang...",
    wrong: "May nangyaring mali",
    wrongHint: "Hindi nag-load ang page na ito. Subukan ulit, o bumalik sa home.",
    backHome: "Bumalik sa home",
    checkInternet: "I-check ang internet mo, tapos subukan ulit.",
    again: "Subukan ulit",
    close: "Isara",
    dismiss: "Isara",
    select: "Pumili",
    selectOne: (name: string) => `Piliin ang ${name}`,
    selected: (n: number) => `${n} ang napili`,
    selectedItems: "Mga napili",
    selectAll: "Piliin lahat",
    clear: "I-unselect lahat",
    add: "Idagdag",
    saveChanges: "I-save",
    updateDetails: "Palitan ang details.",
    category: "Category",
    ownCategory: "Sarili mong category",
    backToList: "Bumalik sa listahan ng category",
    showPassword: "Ipakita ang password",
    hidePassword: "Itago ang password",
    dark: "Dark mode",
    language: "Language",
    this: "Ito",
    gone: (name: string) => `Mabubura na talaga ang "${name}". Hindi na ito maibabalik.`,
    goneAll: "Mabubura na talaga ang mga ito. Hindi na maibabalik.",
    pageBroke: "Hindi nag-load ang page na ito",
    pageBrokeHint: "Sa amin ang problema. Subukan ulit mamaya.",
  },

  auth: {
    home: "Home ng Trackr",
    welcome: "Welcome back",
    noAccount: "Wala ka pang account?",
    signUp: "Mag-sign up",
    haveOne: "May account ka na?",
    logIn: "Mag-log in",
    loggingIn: "Nagla-log in...",
    name: "Pangalan",
    email: "Email",
    password: "Password",
    repeat: "Ulitin ang password",
    atLeast: "Hindi bababa sa 8 characters",
    forgot: "Nakalimutan ang password?",
    forgotIntro: "Ilagay ang email mo at magse-send kami ng reset link.",
    send: "I-send ang reset link",
    sending: "Sine-send...",
    back: "Bumalik sa login",
    check: "I-check ang email mo",
    onItsWay: "Kung may account ang email na iyan, parating na ang reset link.",
    openLink: (email: string) => `Buksan ang link na sinend namin sa ${email} para matapos ang sign up.`,
    create: "Gumawa ng account",
    creating: "Ginagawa ang account...",
    submitCreate: "Gumawa ng account",
    privacyBefore: "Tingnan kung ano ang sine-save namin sa",
    privacyLink: "privacy page",
    expired: "Expired na ang link na ito",
    expiredIntro: "Isang beses lang gumagana ang reset link, at sandali lang.",
    newLink: "Mag-send ng bagong link",
    setNew: "Gumawa ng bagong password",
    newPassword: "Bagong password",
    repeatNew: "Ulitin ang bagong password",
    savePassword: "I-save ang password",
    changed: "Napalitan na ang password.",
  },

  logout: {
    button: "Mag-log out",
    title: "Mag-log out?",
    intro: "Babalik ka sa login page. Mabubura sa device na ito ang data ng pera mo.",
    unsent: (n: number) => `${entries(n)} Pag nag-log out ka ngayon, mabubura na ito.`,
    done: "Naka-log out ka na.",
  },

  home: {
    hi: (name: string) => `Hi, ${name}!`,
    welcome: (name: string) => `Welcome back, ${name}!`,
    intro: "Eto kung saan napunta ang pera mo.",
    failed: "Hindi ma-load ang pera mo",
    balance: "Total na pera",
    across: (n: number) => `Sa ${accounts(n)}`,
    noAccounts: "Lahat ng income bawas ang gastos",
    income: "Income ngayong buwan",
    expenses: "Gastos ngayong buwan",
    noCompare: "Walang maikukumpara sa nakaraang buwan",
    same: "Kapareho noong nakaraang buwan",
    change: (percent: number) =>
      `${Math.abs(percent)}% na mas ${percent > 0 ? "malaki" : "maliit"} kaysa nakaraang buwan`,
    chart: "Income at gastos",
    chartRange: "Huling 6 na buwan",
    chartEmpty: "Wala pang data",
    chartEmptyHint: "Maglista muna para makita ang chart mo.",
    chartIncome: "Income",
    chartExpenses: "Gastos",
    breakdown: "Saan napunta?",
    breakdownRange: "Ngayong buwan",
    breakdownEmpty: "Wala pang gastos ngayong buwan",
    breakdownEmptyHint: "Dito lalabas ang mga gastos na ililista mo.",
  },

  accounts: {
    title: "Accounts",
    intro: "Lahat ng wallet mo, nasa isang lugar.",
    failed: "Hindi ma-load ang accounts mo",
    addShort: "Magdagdag",
    addRest: "ng account",
    count: accounts,
    filter: "I-filter ayon sa type",
    all: "Lahat",
    types: { bank: "Bank account", ewallet: "E-wallet", cash: "Cash", credit: "Credit card" },
    shortTypes: { bank: "Bank", ewallet: "E-wallet", cash: "Cash", credit: "Credit" },
    none: (type?: string) => (type ? `Wala ka pang ${type} account` : "Wala ka pang account"),
    noneHint: "Magdagdag ng isa para makita ang balance dito.",
    delete: (n: number) => (n === 1 ? "Burahin ang account?" : `Burahin ang ${n} accounts?`),
    keeps: "Nasa listahan pa rin ang mga transaction nito.",
    add: "Magdagdag ng account",
    edit: "I-edit ang account",
    form: "Bank, e-wallet, cash o credit card.",
    name: "Pangalan ng account",
    nameHint: "Halimbawa, BPI Savings",
    type: "Type",
    balance: "Balance ngayon (₱)",
    creditHint: "May utang sa card na ito? Lagyan ng minus sa unahan, gaya ng -5,000.",
    spend: "Panggastos ko ang account na ito",
    spendHint: "Kasama ito sa Pwede pa ngayon. I-off kung pang-ipon.",
  },

  goals: {
    title: "Goals",
    intro: "Mag-ipon para sa gusto mo talaga.",
    failed: "Hindi ma-load ang goals mo",
    addShort: "Magdagdag",
    addRest: "ng goal",
    none: "Wala ka pang goal",
    noneHint: "Maglagay ng target at petsa, tapos panoorin mong mapuno ang bar.",
    delete: (n: number) => (n === 1 ? "Burahin ang goal?" : `Burahin ang ${n} goals?`),
    noDate: "Walang petsa",
    overdue: (date: string) => `${date}, lampas na`,
    today: "Hanggang ngayon na lang",
    left: (date: string, days: number) => `${date}, ${araw(days)} pa`,
    done: "Naabot mo na 🎉",
    of: (amount: string) => `sa ${amount}`,
    progress: (title: string) => `Ipon para sa ${title}`,
    saved: (percent: number) => `${percent}% na ang naipon`,
    toGo: (amount: string) => `${amount} pa`,
    add: "Magdagdag ng goal",
    edit: "I-edit ang goal",
    form: "Ano ang pag-iipunan mo?",
    name: "Pangalan ng goal",
    nameHint: "Halimbawa, Japan trip",
    target: "Target na ipon (₱)",
    soFar: "Naipon na (₱)",
    date: "Target date",
  },

  entry: {
    add: "Maglista",
    addShort: "Maglista",
    addRest: "",
    edit: "I-edit ang nilista",
    form: "Bagong gastos o income.",
    type: "Type",
    title: "Para saan?",
    amount: "Magkano (₱)",
    account: "Account (optional)",
    accountHint: "Magbabago rin ang balance ng account na ito.",
    notLinked: "Walang account",
    date: "Petsa",
    note: "Note (optional)",
    failed: "Hindi ma-load ang listahan mo",
    pages: "Mga page",
    delete: (n: number) => (n === 1 ? "Burahin ito sa listahan?" : `Burahin ang ${n} sa listahan?`),
  },

  ai: {
    title: "AI insights",
    failed: "Hindi ma-load ang insights mo",
    working: "Binabasa ang buwan mo...",
    again: "Gumawa ulit",
    start: "Gumawa ng insights",
    sends: "Total lang ng bawat category ang pinapadala sa AI. English ang sagot nito.",
    how: "Paano ito gumagana",
    loading: "Nilo-load ang insights",
    pastFailed: "Hindi ma-load ang mga dating insights. Mag-refresh para subukan ulit.",
    made: (when: string) =>
      `Ginawa noong ${when}. Pwedeng magkamali ang AI, kaya gabay lang ito at hindi financial advice.`,
    none: "Wala pa ngayong buwan. Gumawa ng isa para makita kung kumusta ang buwan mo.",
    noEntries: "Maglista muna ng ilan, tapos balikan mo ito.",
    earlier: "Mga nauna ngayong buwan",
    pattern: "Paano ka gumastos",
    compared: "Kumpara sa nakaraang buwan",
    budget: "Mga idea sa budget",
    savings: "Tips sa pag-iipon",
    errors: {
      login: "Mag-log in ulit.",
      off: "Hindi available ang AI insights ngayon.",
      daily: "Naabot mo na ang limit ngayong araw. Subukan ulit bukas.",
      empty: "Maglista muna ng kahit isa ngayong buwan o nakaraang buwan.",
      burst: "Ang daming request. Subukan ulit pagkatapos ng ilang minuto.",
      busy: "Busy ang AI ngayon. Subukan ulit pagkatapos ng isang minuto.",
      broken: "May nangyaring mali. Subukan ulit.",
      failed: "Hindi nagawa ang insights mo. Subukan ulit.",
      noSignal: "Hindi maabot ang Trackr. I-check ang internet mo, tapos subukan ulit.",
    },
  },

  settings: {
    title: "Settings",
    intro: "Ang profile at data mo.",
    profile: "Profile",
    changePassword: "Palitan ang password",
    money: "Pera mo",
    moneyHint: "Ang sahod, ipon na hindi gagalawin, at mga panggastos na account",
    preferences: "Preferences",
    homeScreen: "Ilagay ang Trackr sa home screen mo",
    homeScreenHint:
      "iPhone: Share sa Safari, tapos Add to Home Screen. Android: menu ng Chrome, tapos Add to Home screen.",
    currency: "Currency",
    peso: "Philippine peso (₱)",
    data: "Data mo",
    export: "I-export ang listahan",
    exportHint: "CSV file para sa Excel o Google Sheets",
    exportPlans: "I-export ang bills, utang at lipat",
    exportPlansHint: "Isang CSV file para sa tatlo",
    privacy: "Privacy",
    privacyHint: "Ano ang sine-save ng Trackr at ano ang hindi",
    account: "Account",
    delete: "Burahin ang account",
    deleteHint: "Mabubura ang login mo at lahat ng data mo",
    editName: "Palitan ang pangalan",
    editNameIntro: "Ito ang tawag sa iyo ng Trackr.",
    nameSaved: "Napalitan na ang pangalan.",
    passwordIntro: "Mala-log out ang iba mong device.",
    currentPassword: "Password ngayon",
    wrongPassword: "Hindi iyan ang password mo.",
    deleteTitle: "Burahin ang account mo",
    deleteIntro: "Hindi na ito maibabalik.",
    deleteAll: "Burahin lahat",
    deleteWhat:
      "Mabubura lahat: ang login, transactions, accounts, bills, utang, lipat, goals, sahod at insights mo. I-export muna ang dalawang file kung gusto mo ng kopya.",
    yourPassword: "Password mo",
  },

  said: {
    transactions: {
      added: "Nalista na.",
      updated: "Na-save na.",
      deleted: (n: number) => (n === 1 ? "Nabura na." : `Nabura na ang ${n}.`),
    },
    accounts: {
      added: "Nadagdag na ang account.",
      updated: "Na-save na ang account.",
      deleted: (n: number) => (n === 1 ? "Nabura na ang account." : `Nabura na ang ${n} accounts.`),
    },
    goals: {
      added: "Nadagdag na ang goal.",
      updated: "Na-save na ang goal.",
      deleted: (n: number) => (n === 1 ? "Nabura na ang goal." : `Nabura na ang ${n} goals.`),
    },
    bills: { added: "Nadagdag na ang bill.", updated: "Na-save na ang bill.", deleted: () => "Nabura na ang bill." },
    loans: { added: "Nalista na ang utang.", updated: "Na-save na ang utang.", deleted: () => "Nabura na ang utang." },
    loan_payments: { added: "Nalista na ang bayad.", updated: "Na-save na ang bayad.", deleted: () => "Nabura na ang bayad." },
    transfers: { added: "Nalipat na ang pera.", updated: "Na-save na ang lipat.", deleted: () => "Nabura na ang lipat." },
  },

  errors: {
    generic: "May nangyaring mali. Subukan ulit.",
    noSignal: "Hindi maabot ang Trackr. I-check ang internet mo, tapos subukan ulit.",
    wrongLogin: "Mali ang email o password.",
    confirmFirst: "I-confirm muna ang email mo. I-check ang inbox mo.",
    emailTaken: "May account na ang email na iyan. Subukang mag-log in.",
    weakPassword: "Madaling hulaan ang password na iyan. Subukan ang mas mahaba.",
    samePassword: "Gumamit ng password na iba sa ngayon.",
    tooManyTries: "Ang dami nang subok. Maghintay ng ilang minuto, tapos subukan ulit.",
    tooManyEmails: "Ang dami nang na-send na email. Maghintay ng ilang minuto, tapos subukan ulit.",
    badEmail: "Mukhang mali ang email na iyan.",
    closed: "Sarado muna ang sign up ngayon.",
    session: "Natapos na ang session mo. Mag-log in ulit.",
    notAllowed: "Hindi mo pwedeng gawin iyan.",
    badValue: "May hindi pwedeng value. I-check ang form, tapos subukan ulit.",
    accountGone: "Wala na ang account na iyan. Pumili ng iba.",
  },
};
