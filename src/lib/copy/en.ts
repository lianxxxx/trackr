import { dateNear, daysUntil, formatShortDate, weekdayOf } from "@/lib/dates";
import { formatPeso } from "@/lib/money";
import type { Home } from "@/lib/home";
import type { KayaBa } from "@/lib/kayaBa";
import type { Peligro } from "@/lib/peligro";
import type { PwedePa } from "@/lib/pwedePa";

// The words of the app in English. fil.ts has the same ones in Filipino.
// No jokes on errors, on delete, or when someone is out of money.

/** Someone without a fixed payday picked a date instead. */
const untilThen = (until: string | null) =>
  until ? `until ${formatShortDate(until)}` : "until payday";
const inDays = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;
const entries = (n: number) => `${n} ${n === 1 ? "entry has" : "entries have"} not been sent yet.`;

const accounts = (n: number) => `${n} ${n === 1 ? "account" : "accounts"}`;

const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const en = {
  weekdays,

  nav: {
    home: "Dashboard",
    list: "Transactions",
    bills: "Bills",
    utang: "Debts",
    more: "More",
    accounts: "Accounts",
    goals: "Goals",
    insights: "AI Insights",
    settings: "Settings",
    collapse: "Collapse",
    skip: "Skip to content",
  },

  pwede: {
    label: "Safe to spend today",
    line(p: PwedePa, until: string | null = null): string {
      switch (p.status) {
        case "short":
          return `You are ${formatPeso(p.shortBy)} short for your bills and savings ${until ? untilThen(until) : "before payday"}.`;
        case "empty":
          return `All your money is already set aside ${untilThen(until)}.`;
        case "done-today":
          return p.tomorrow === null
            ? `You have spent today's share. ${until ? "This is the last day of the date you picked." : "Payday is tomorrow."}`
            : `You have spent today's share. Tomorrow you get ${formatPeso(p.tomorrow)}.`;
        default:
          if (until) return `${inDays(p.daysLeft)} to go, ${untilThen(until)}.`;
          return `${inDays(p.daysLeft)} until payday on ${formatShortDate(p.end)}.`;
      }
    },
  },

  /** Shown on payday until the pay is in the list. */
  paydayToday:
    "It's payday. If your pay is not in your balance yet, add it, like salary 18000.",
  /** Big buys that the daily pace skips. */
  leftOut: (amount: number) =>
    `Your daily pace leaves out ${formatPeso(amount)} in one-time buys.`,

  setup: {
    title: {
      payday: "How much can you spend today?",
      accounts: "Which money do you spend from?",
      date: "The date you picked has passed.",
    },
    intro: {
      payday: "Two quick questions, then you'll see your number.",
      accounts: "Pick at least one. Credit cards are not counted.",
      date: "Until when is the next one?",
    },
    when: "When do you get paid?",
    kinds: {
      "twice-monthly": "Twice a month",
      monthly: "Monthly",
      weekly: "Weekly",
      until: "It varies",
    },
    day1: "First day",
    day2: "Second day",
    day: "Payday",
    lastDay: "Last day",
    until: "Until when should your money last?",
    money: "How much do you have now?",
    moneyHint: "Only the money you spend from. Leave blank what you don't have.",
    pick: "Which ones do you spend from?",
    setAside: "Savings set aside",
    setAsideHint: "Money in these accounts that you don't want to touch.",
    submit: "Show my number",
    edit: "Payday and savings",
    editIntro: "Safe to spend is based on this.",
    editLink: "Change payday or savings",
    save: "Save",
  },

  kaya: {
    title: "Can I afford it?",
    label: "What do you want to buy, and how much is it?",
    placeholder: "2500 shoes",
    from: (account: string) => `This comes out of ${account}.`,
    answer(k: KayaBa, until: string | null = null): string {
      const perDay = formatPeso(Math.floor("perDay" in k ? k.perDay : 0));
      switch (k.answer) {
        case "today":
          return `Yes. You still have ${formatPeso(k.leftToday)} for today.`;
        case "yes":
          return `Yes, but you'll have ${perDay} a day ${untilThen(until)}.`;
        case "tight":
          return k.perDay >= 1
            ? `Yes, but it's tight. You'll have ${perDay} a day ${untilThen(until)}.`
            : `Yes, but nothing will be left ${untilThen(until)}.`;
        default:
          return `Not yet. You are ${formatPeso(k.missing)} short.`;
      }
    },
    buy: "I bought it",
    goal: "Make it a goal",
    thing: "Something to buy",
  },

  peligro(p: Peligro, end: string, until: string | null = null): string {
    const payday = formatShortDate(end);
    const need = until ? `It needs to last ${untilThen(until)}.` : `Payday is ${payday}.`;
    switch (p.status) {
      case "safe":
        return `At this pace, your money lasts ${untilThen(until)}.`;
      case "watch":
      case "danger":
        return p.pace === null
          ? `There is not enough for your bills on ${formatShortDate(p.runsOut)}. ${need}`
          : `At this pace, your money runs out on ${formatShortDate(p.runsOut)}. ${need}`;
      case "out":
        return `There is nothing left to spend until ${until ? formatShortDate(until) : payday}.`;
      default:
        return "There are not enough entries yet to tell if your money will last. Give it a week.";
    }
  },

  /** The two sentences under the number, the more urgent one first. */
  underNumber({ pwede, peligro, until }: Home): [string, string] {
    const today = en.pwede.line(pwede, until);
    const ahead = en.peligro(peligro, pwede.end, until);
    return pwede.status === "ok" ? [ahead, today] : [today, ahead];
  },

  math: {
    open: "How we got this",
    lines(p: PwedePa, until: string | null = null): { label: string; value: string }[] {
      return [
        { label: "Your money now", value: formatPeso(p.money) },
        ...(p.billsTotal > 0
          ? [{ label: until ? `Bills ${untilThen(until)}` : "Bills before payday", value: `-${formatPeso(p.billsTotal)}` }]
          : []),
        ...(p.setAside > 0
          ? [{ label: "Savings set aside", value: `-${formatPeso(p.setAside)}` }]
          : []),
        // Already short, so there is nothing to divide.
        ...(p.status === "short" ? [] : en.math.share(p)),
      ];
    },
    share(p: PwedePa): { label: string; value: string }[] {
      return [
        ...(p.spentToday > 0
          ? [{ label: "Add back what you spent today", value: `+${formatPeso(p.spentToday)}` }]
          : []),
        { label: `Divided by ${inDays(p.daysLeft)}`, value: formatPeso(p.perDay) },
        ...(p.spentToday > 0
          ? [{ label: "Spent today", value: `-${formatPeso(p.spentToday)}` }]
          : []),
      ];
    },
    total(p: PwedePa): { label: string; value: string } {
      if (p.status === "short") return { label: "Short by", value: formatPeso(p.shortBy) };
      if (p.status === "done-today" && p.overBy > 0) {
        return { label: "Over today's share", value: formatPeso(p.overBy) };
      }
      return { label: "Safe to spend today", value: formatPeso(p.today) };
    },
  },

  add: {
    label: "Quick add",
    placeholder: "140 milktea gcash",
    save: "Add",
    noAmount: "Add a price, like 140 milktea.",
    unsure: (amount: number) => `Is ${formatPeso(amount)} right?`,
    transfer: "This looks like a transfer, not spending.",
    expense: "Expense",
    income: "Income",
    flip: (now: string) => `${now}. Tap to change.`,
    account: "Account",
    noAccount: "No account is linked, so your number won't change.",
    notCounted: (account: string) =>
      `${account} is not money you spend from, so your number won't change.`,
    wait: "One moment, your accounts are still loading.",
    noAccounts: "Couldn't load your accounts. Check your internet, then try again.",
    failed: (title: string, amount: number) => `Not saved: ${title}, ${formatPeso(amount)}.`,
    retry: "Try again",
    drop: "Discard",
    full: "Full form",
    noTitle: { expense: "Expense", income: "Income" },
    saved: (title: string, amount: number) => `Added: ${title}, ${formatPeso(amount)}.`,
    undo: "Undo",
    undone: "Undone.",
  },

  list: {
    title: "Transactions",
    intro: "Every peso in and out.",
    recent: "Recent transactions",
    all: "View all",
    search: "Search transactions",
    none: "Nothing matches. Try a different search or filter.",
    empty: "No transactions yet. Type your first one below, like 65 coffee.",
    range: (first: number, last: number, all: number) => `${first} to ${last} of ${all}`,
    previous: "Previous page",
    next: "Next page",
    more: "Show more",
    clear: "Clear filters",
    select: "Select",
    type: "Type",
    category: "Category",
    account: "Account",
    accountFilter: "Account filter",
  },

  route: {
    payday: "Payday",
    paydayOn: (date: string) => `Payday ${formatShortDate(date)}`,
    until: (date: string) => `Until ${formatShortDate(date)}`,
    outOn: (date: string) => `Runs out ${formatShortDate(date)}`,
    calendar: (until: string | null) => `From today ${untilThen(until)}`,
    outLong: "Money runs out",
  },

  day(date: string, today: string, yesterday: string): string {
    if (date === today) return "Today";
    if (date === yesterday) return "Yesterday";
    return `${weekdays[weekdayOf(date)]}, ${formatShortDate(date)}`;
  },

  /** How far a due date is. */
  due(date: string, today: string): string {
    const days = daysUntil(date, today);
    if (days === 0) return "Today";
    if (days === 1) return "Tomorrow";
    if (days < 0) return `${inDays(-days)} late`;
    return `In ${inDays(days)}`;
  },

  offline: {
    none: "No signal. You're seeing the last saved copy. You can still add entries.",
    waiting: (n: number) =>
      `${entries(n)} Kept on this device, and sent by itself once there is signal.`,
    notKept: (n: number) =>
      `${entries(n)} This browser can't keep it, so don't close Trackr yet.`,
    old: "Couldn't get the latest. You're seeing the last saved copy.",
    unsent: "Not sent yet",
    send: "Send now",
  },

  form: {
    required: "This is required.",
    amount: "Enter an amount greater than 0.",
    tooBig: "That amount is too large.",
    tooLong: (max: number) => `Use ${max} characters or fewer.`,
    date: "Pick a date.",
    day: "Pick a day.",
    otherDay: "Pick a different day.",
    fromToday: "Pick a date from today on.",
    unreadable: "Enter a valid amount.",
    atLeastOne: "Enter at least one.",
    account: "Pick an account.",
    sameAccount: "Pick a different account.",
    fee: "Enter 0 or more.",
    onlyLeft: (left: number) => `Only ${formatPeso(left)} is left.`,
    /** Said when a box is left empty. */
    needs: {
      title: "Title is required.",
      category: "Category is required.",
      accountName: "Account name is required.",
      goalTitle: "Goal title is required.",
      name: "Name is required.",
      email: "Email is required.",
      password: "Password is required.",
    },
    balance: "Enter the current balance.",
    target: "Enter a target greater than 0.",
    targetDate: "Pick a target date.",
    overTarget: "This can't be more than the target.",
    email: "Enter a valid email, like name@example.com.",
    shortPassword: "Use at least 8 characters.",
    longPassword: "Use 72 characters or fewer.",
    noMatch: "Passwords don't match.",
    currentPassword: "Enter your current password.",
    yourPassword: "Enter your password.",
    cancel: "Cancel",
    saving: "Saving...",
  },

  bills: {
    title: "Bills",
    subtitle: "What's due, and when.",
    add: "Add bill",
    edit: "Edit bill",
    intro: "Trackr sets this money aside before payday.",
    empty: "No bills yet. Add your rent, electricity or internet so you don't spend that money.",
    failed: "Couldn't load your bills",
    delete: "Delete bill?",
    deleteHint: "Its past payments stay in your list.",
    late: "Overdue",
    soon: "Before payday",
    later: "After payday",
    after: "After that",
    next: "Coming up",
    name: "Bill name",
    amount: "Amount (₱)",
    due: "Next due date",
    repeat: "How often?",
    repeats: { weekly: "Weekly", monthly: "Monthly", yearly: "Yearly" },
    from: "Paid from",
    noAccount: "No account",
    paid: "Mark paid",
    payTitle: (title: string) => `Mark ${title} as paid?`,
    payIntro: "This is added as an expense, only once.",
    payDate: "When did you pay?",
    done: (title: string) => `${title} is paid.`,
    already: (title: string) => `The payment for ${title} is already saved.`,
    calendar: "Add to calendar",
    calendarHint: "Open the file and your phone will remind you a day before each bill.",
    save: "Save",
  },

  utang: {
    title: "Debts",
    subtitle: "Who owes whom. Not counted as income or spending.",
    toMe: "Owed to you",
    iOwe: "You owe",
    add: "Add debt",
    edit: "Edit debt",
    intro: "This is not counted as income or spending.",
    empty: "No debts. Nice.",
    who: "Who?",
    which: "Who owes whom?",
    ways: { owed_to_me: "They owe me", i_owe: "I owe them" },
    amount: "How much? (₱)",
    date: "When?",
    due: "When will it be paid back? (optional)",
    note: "What for? (optional)",
    from: "Which account did it come from?",
    into: "Which account did it go to?",
    noAccount: "Just list it, don't change a balance",
    left: (amount: number) => `left of ${formatPeso(amount)}`,
    since: (date: string, today: string) => `Since ${dateNear(date, today)}`,
    pay: "Got paid",
    payBack: "I paid",
    payTitle: (person: string) => `Payment from ${person}`,
    payMine: (person: string) => `Payment to ${person}`,
    payIntro: (left: number) => `${formatPeso(left)} is left. You can pay in parts.`,
    settled: "All paid",
    history: "Payments",
    removePayment: (amount: number) => `Delete the ${formatPeso(amount)} payment`,
    singil: "Remind",
    remaining: (money: string) => `remaining ${money}`,
    messages: {
      mahinhin: (person: string, money: string, since: string) =>
        `Hi ${person}, how are you? Sorry to bother you. When you can, could you pay back the ${money} from ${since}? No pressure, thank you!`,
      normal: (person: string, money: string, since: string) =>
        `Hi ${person}! Just a reminder about the ${money} from ${since}. When do you think you can pay it back? Thanks!`,
      birthday: (person: string, money: string, since: string) =>
        `Hey ${person}, happy birthday! Not yet? Then it's an early one. It reminded me of the ${money} from ${since}. You can pay it back once we have cake money. 😄`,
    },
    failed: "Couldn't load your debts",
    mood: "Mood",
    delete: "Delete debt?",
    deleteHint: (person: string) =>
      `This removes the debt with ${person} and its payments, and puts the account balances back.`,
    deletePayment: "Delete payment?",
    deletePaymentHint: "It will count as unpaid again, and the account balance goes back.",
    singilIntro: "You send it yourself. Trackr never sends anything.",
    tones: { mahinhin: "Gentle", normal: "Normal", birthday: "Oh, it's your birthday" },
    message: "Message",
    copy: "Copy",
    copied: "Copied.",
    copyFailed: "Couldn't copy. Select the text and copy it.",
    share: "Share",
  },

  insights: {
    title: "Insights",
    subtitle: "Where your money went.",
    spent: "Total spent",
    previous: "Previous month",
    next: "Next month",
    /** The current month is compared up to the same day of the month before. */
    compare(total: number, before: number, last: string, current: boolean): string {
      const when = current ? `at this point in ${last}` : `in ${last}`;
      if (before === 0) return `No spending was listed ${when}.`;
      const gap = Math.abs(Math.round((total - before) * 100) / 100);
      if (gap === 0) return `The same as ${when}.`;
      return `${formatPeso(gap)} ${total > before ? "more" : "less"} than ${when}.`;
    },
    lastMonth: (before: number, current: boolean) =>
      `${formatPeso(before)} ${current ? "at this point " : ""}last month`,
    months: "Month by month",
    inOut: (income: number, expenses: number) =>
      `${formatPeso(income)} in, ${formatPeso(expenses)} out`,
    left: "Left",
    short: "Over",
    empty: "Nothing here yet. Add an expense below first.",
    demo: "With your own account, AI can also read your month. It only sees the total of each category.",
  },

  resibo: {
    title: "Monthly receipt",
    intro: "A picture you can save or show. Trackr doesn't send it anywhere.",
    open: "Make a receipt",
    show: "Show amounts",
    showHint: "Hidden for now. Only percents are shown.",
    save: "Save",
    share: "Share",
    failed: "Couldn't make the picture. Try again.",
    total: "Total",
    soFar: (from: string, to: string) => `${from} to ${to}`,
    times: (n: number) => (n === 1 ? "once" : `${n} times`),
    count: (n: number) => `You paid for something ${n === 1 ? "once" : `${n} times`}`,
    busiest: (day: number) => `You buy the most on ${weekdays[day]}s`,
    /** Two names for each category. They take turns every month. */
    items: {
      Food: ["Full, thank you", "Eat first, budget later"],
      Transport: ["Would walk, too hot", "Are we there yet"],
      Shopping: ["I deserve this", "Was just looking"],
      Bills: ["Adulting fee", "Keeping the lights on"],
      Health: ["Taking care of me", "Body comes first"],
      Entertainment: ["Cure for a long week", "A little fun"],
      Other: ["This and that", "Don't ask"],
    },
    thanks: ["Thank you, you made it again!", "Come back on payday."],
    /** When the money is out. */
    plainThanks: ["Thank you."],
    fine: "This is not an official receipt.",
    made: "trackr.leyanne.com",
  },

  lipat: {
    title: "Transfer",
    intro: "This is not income or spending. Only the fee is.",
    from: "From",
    to: "To",
    pick: "Pick one",
    amount: "How much? (₱)",
    fee: "Fee (₱, if any)",
    date: "When?",
    submit: "Move money",
    history: "Transfers",
    failed: "Couldn't load your transfers",
    deleteOne: (line: string, amount: string) => `Delete: ${line}, ${amount}`,
    delete: "Delete transfer?",
    deleteHint: "The money goes back to where it was, and the fee is taken off your list.",
    line: (from: string, to: string) => `${from} to ${to}`,
    gone: "a deleted account",
    withFee: (fee: number) => `${formatPeso(fee)} fee`,
  },

  demo: {
    mood: "Situation",
    join: "Create your own account",
    note: "This is made-up data. It's gone when you refresh.",
    moods: { ayos: "Doing fine", ingat: "Careful", peligro: "In danger", kulang: "Short" },
  },

  /** Small words that many screens share. */
  ui: {
    loading: "Loading",
    edit: "Edit",
    delete: "Delete",
    actions: (name: string) => `Actions for ${name}`,
    wait: "One moment...",
    wrong: "Something went wrong",
    wrongHint: "This page didn't load. Try again, or head back home.",
    backHome: "Back to home",
    checkInternet: "Check your internet, then try again.",
    again: "Try again",
    close: "Close",
    dismiss: "Dismiss",
    select: "Select",
    selectOne: (name: string) => `Select ${name}`,
    selected: (n: number) => `${n} selected`,
    selectedItems: "Selected items",
    selectAll: "Select all",
    clear: "Clear",
    add: "Add",
    saveChanges: "Save changes",
    updateDetails: "Update the details.",
    category: "Category",
    ownCategory: "Your category",
    backToList: "Back to the category list",
    showPassword: "Show password",
    hidePassword: "Hide password",
    dark: "Dark mode",
    language: "Language",
    this: "This",
    gone: (name: string) => `"${name}" will be gone for good.`,
    goneAll: "They will be gone for good.",
    pageBroke: "This page didn't load",
    pageBrokeHint: "Something broke on our side. Try again in a moment.",
  },

  auth: {
    home: "Trackr home",
    welcome: "Welcome back",
    noAccount: "No account yet?",
    signUp: "Sign up",
    haveOne: "Already have one?",
    logIn: "Log in",
    loggingIn: "Logging in...",
    name: "Name",
    email: "Email",
    password: "Password",
    repeat: "Repeat password",
    atLeast: "At least 8 characters",
    forgot: "Forgot password?",
    forgotIntro: "Enter your email and we'll send a reset link.",
    send: "Send reset link",
    sending: "Sending...",
    back: "Back to login",
    check: "Check your email",
    onItsWay: "If that email has an account, a reset link is on its way.",
    openLink: (email: string) => `Open the link we sent to ${email} to finish signing up.`,
    create: "Create your account",
    creating: "Creating account...",
    submitCreate: "Create account",
    privacyBefore: "See what we keep on the",
    privacyLink: "privacy page",
    expired: "This link expired",
    expiredIntro: "Reset links work once and only for a short time.",
    newLink: "Send a new link",
    setNew: "Set a new password",
    newPassword: "New password",
    repeatNew: "Repeat new password",
    savePassword: "Save password",
    changed: "Password changed.",
  },

  logout: {
    button: "Log out",
    title: "Log out?",
    intro: "You'll go back to the login page. Your money data is cleared from this device.",
    unsent: (n: number) =>
      `${entries(n)} Logging out now deletes ${n === 1 ? "it" : "them"} for good.`,
    done: "You've been logged out.",
  },

  home: {
    hi: (name: string) => `Hi, ${name}!`,
    welcome: (name: string) => `Welcome back, ${name}!`,
    intro: "Here's where your money went.",
    failed: "Couldn't load your money",
    balance: "Total balance",
    across: (n: number) => `Across ${accounts(n)}`,
    noAccounts: "All income minus all expenses",
    income: "Income this month",
    expenses: "Expenses this month",
    noCompare: "Nothing to compare from last month",
    same: "Same as last month",
    change: (percent: number) =>
      `${Math.abs(percent)}% ${percent > 0 ? "more" : "less"} than last month`,
    chart: "Income vs expenses",
    chartRange: "Last 6 months",
    chartEmpty: "No data yet",
    chartEmptyHint: "Add transactions to see your chart.",
    chartIncome: "Income",
    chartExpenses: "Expenses",
    breakdown: "Spending breakdown",
    breakdownRange: "This month",
    breakdownEmpty: "No spending this month",
    breakdownEmptyHint: "Expenses you add will show up here.",
  },

  accounts: {
    title: "Accounts",
    intro: "Every wallet in one place.",
    failed: "Couldn't load your accounts",
    addShort: "Add",
    addRest: "account",
    count: accounts,
    filter: "Filter by type",
    all: "All",
    types: { bank: "Bank Account", ewallet: "E-Wallet", cash: "Cash", credit: "Credit Card" },
    shortTypes: { bank: "Bank", ewallet: "E-Wallet", cash: "Cash", credit: "Credit" },
    none: (type?: string) => (type ? `No ${type} accounts yet` : "No accounts yet"),
    noneHint: "Add one to keep its balance here.",
    delete: (n: number) => (n === 1 ? "Delete account?" : `Delete ${n} accounts?`),
    keeps: "Linked transactions stay in your list.",
    add: "Add account",
    edit: "Edit account",
    form: "Add a bank, e-wallet, cash or credit card.",
    name: "Account name",
    nameHint: "For example, BPI Savings",
    type: "Type",
    balance: "Current balance (₱)",
    creditHint: "Owe money on this card? Start with a minus, like -5,000.",
    spend: "I spend from this account",
    spendHint: "It counts in Safe to spend. Turn it off for savings.",
  },

  goals: {
    title: "Goals",
    intro: "Save for something real.",
    failed: "Couldn't load your goals",
    addShort: "Add",
    addRest: "goal",
    none: "No goals yet",
    noneHint: "Set a target and a date, then watch the bar fill up.",
    delete: (n: number) => (n === 1 ? "Delete goal?" : `Delete ${n} goals?`),
    noDate: "No date",
    overdue: (date: string) => `${date}, overdue`,
    today: "Due today",
    left: (date: string, days: number) => `${date}, ${inDays(days)} left`,
    done: "Done 🎉",
    of: (amount: string) => `of ${amount}`,
    progress: (title: string) => `${title} progress`,
    saved: (percent: number) => `${percent}% saved`,
    toGo: (amount: string) => `${amount} to go`,
    add: "Add goal",
    edit: "Edit goal",
    form: "Set something to save for.",
    name: "Goal title",
    nameHint: "For example, Japan trip",
    target: "Target amount (₱)",
    soFar: "Saved so far (₱)",
    date: "Target date",
  },

  /** The full form of one transaction. */
  entry: {
    add: "Add transaction",
    addShort: "Add",
    addRest: "transaction",
    edit: "Edit transaction",
    form: "Record a new income or expense.",
    type: "Type",
    title: "Title",
    amount: "Amount (₱)",
    account: "Account (optional)",
    accountHint: "This account's balance will update too.",
    notLinked: "Not linked",
    date: "Date",
    note: "Note (optional)",
    failed: "Couldn't load your transactions",
    pages: "Pages",
    delete: (n: number) => (n === 1 ? "Delete transaction?" : `Delete ${n} transactions?`),
  },

  ai: {
    title: "AI insights",
    failed: "Couldn't load your insights",
    working: "Reading your month...",
    again: "Generate again",
    start: "Generate insights",
    sends: "Sends only your totals per category to an AI model.",
    how: "How this works",
    loading: "Loading insights",
    pastFailed: "Couldn't load your past insights. Refresh to try again.",
    made: (when: string) =>
      `Made ${when}. AI can be wrong, so treat this as a starting point and not financial advice.`,
    none: "Nothing yet this month. Generate one to see how your month looks.",
    noEntries: "Add a few transactions first, then come back.",
    earlier: "Earlier this month",
    pattern: "Spending pattern",
    compared: "Compared to last month",
    budget: "Budget ideas",
    savings: "Savings tips",
    /** What can come back instead of a report. The server sends the name of one. */
    errors: {
      login: "Please log in again.",
      off: "AI insights aren't available right now.",
      daily: "You've hit today's limit. Try again tomorrow.",
      empty: "Add a transaction from this month or last month first.",
      burst: "Too many requests. Try again in a few minutes.",
      busy: "The AI is busy right now. Try again in a minute.",
      broken: "Something went wrong. Please try again.",
      failed: "Couldn't make your insights. Please try again.",
      noSignal: "Can't reach Trackr. Check your internet and try again.",
    },
  },

  settings: {
    title: "Settings",
    intro: "Your profile and your data.",
    profile: "Profile",
    changePassword: "Change password",
    money: "Your money",
    moneyHint: "Your payday, savings set aside, and spending accounts",
    preferences: "Preferences",
    homeScreen: "Put Trackr on your home screen",
    homeScreenHint:
      "iPhone: Share in Safari, then Add to Home Screen. Android: the Chrome menu, then Add to Home screen.",
    currency: "Currency",
    peso: "Philippine peso (₱)",
    data: "Your data",
    export: "Export transactions",
    exportHint: "A CSV file for Excel or Google Sheets",
    exportPlans: "Export bills, debts and transfers",
    exportPlansHint: "A CSV file with all three",
    privacy: "Privacy",
    privacyHint: "What Trackr keeps and what it doesn't",
    account: "Account",
    delete: "Delete account",
    deleteHint: "Removes your login and all your data",
    editName: "Edit name",
    editNameIntro: "This is how Trackr greets you.",
    nameSaved: "Name updated.",
    passwordIntro: "Your other devices will be logged out.",
    currentPassword: "Current password",
    wrongPassword: "That's not your password.",
    deleteTitle: "Delete your account",
    deleteIntro: "This can't be undone.",
    deleteAll: "Delete everything",
    deleteWhat:
      "Your login, transactions, accounts, bills, debts, transfers, goals, payday and insights will all be deleted. Use both exports first if you want a copy.",
    yourPassword: "Your password",
  },

  /** What a pop-up message says after a change. */
  said: {
    transactions: {
      added: "Transaction added.",
      updated: "Transaction updated.",
      deleted: (n: number) => (n === 1 ? "Transaction deleted." : `${n} transactions deleted.`),
    },
    accounts: {
      added: "Account added.",
      updated: "Account updated.",
      deleted: (n: number) => (n === 1 ? "Account deleted." : `${n} accounts deleted.`),
    },
    goals: {
      added: "Goal added.",
      updated: "Goal updated.",
      deleted: (n: number) => (n === 1 ? "Goal deleted." : `${n} goals deleted.`),
    },
    bills: { added: "Bill added.", updated: "Bill saved.", deleted: () => "Bill deleted." },
    loans: { added: "Debt added.", updated: "Debt saved.", deleted: () => "Debt deleted." },
    loan_payments: { added: "Payment added.", updated: "Payment saved.", deleted: () => "Payment deleted." },
    transfers: { added: "Money moved.", updated: "Transfer saved.", deleted: () => "Transfer deleted." },
  },

  errors: {
    generic: "Something went wrong. Please try again.",
    noSignal: "Can't reach Trackr. Check your internet and try again.",
    wrongLogin: "Wrong email or password.",
    confirmFirst: "Confirm your email first. Check your inbox.",
    emailTaken: "That email already has an account. Try logging in.",
    weakPassword: "That password is too easy to guess. Try a longer one.",
    samePassword: "Use a password that's different from your current one.",
    tooManyTries: "Too many tries. Wait a few minutes, then try again.",
    tooManyEmails: "Too many emails sent. Wait a few minutes, then try again.",
    badEmail: "That email address doesn't look right.",
    closed: "Sign ups are closed right now.",
    session: "Your session ended. Please log in again.",
    notAllowed: "You don't have access to do that.",
    badValue: "One of the values isn't allowed. Check the form and try again.",
    accountGone: "That account no longer exists. Pick another one.",
  },
};

export type Copy = typeof en;
