import { addDays } from "@/lib/dates";
import { MAX_AMOUNT } from "@/lib/money";
import { LIMITS } from "@/lib/schemas";
import type { TransactionType } from "@/lib/types";

// Reads one line like "140 milktea gcash". Runs on the phone, no AI.

export interface QuickAddContext {
  accounts: { id: string; name: string }[];
  /** Past entries, newest first. This is where categories are learned from. */
  history: { title: string; category: string; type: TransactionType }[];
  lastAccountId: string | null;
  today: string;
}

export interface QuickAdd {
  /** Null when no price was found. */
  amount: number | null;
  /** Empty when only a price was typed. */
  title: string;
  type: TransactionType;
  category: string;
  date: string;
  accountId: string | null;
  /** False when the account is the last used one, not one that was typed. */
  accountTyped: boolean;
  /** True when more than one number could be the price. */
  unsureAmount: boolean;
  /** True for lines like "500 gcash to maya". Moving money is not spending. */
  maybeTransfer: boolean;
}

/** Nobody types more than this on purpose, and long pastes would be slow. */
const MAX_LENGTH = 200;

/** Letters and numbers only, so "G-Cash" and "gcash" are the same. */
const plain = (text: string) =>
  text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

const words = (map: Record<string, string>) =>
  new Map(
    Object.entries(map).flatMap(([value, list]) =>
      list.split(" ").map((word) => [word, value] as const),
    ),
  );

const DAYS_AGO = words({
  0: "ngayon today",
  1: "kahapon yesterday kagabi",
  2: "kamakalawa",
});

const INCOME = words({
  Salary: "sahod sweldo suweldo salary bonus",
  Freelance: "raket sideline freelance",
});

/** A salary loan or a load bonus is not income. */
const NOT_INCOME = new Set("loan load utang".split(" "));
/** Paying someone's sahod is spending. For a raket, "bayad" is being paid. */
const NOT_MY_SALARY = new Set("bayad binayaran ni".split(" "));

/** Salary, Freelance, or null when the words do not say money came in. */
function incomeKind(tokens: string[]): string | null {
  const typed = tokens.map(plain);
  // "13th" alone is a date or a floor.
  const at = typed.findIndex(
    (w, i) =>
      INCOME.has(w) ||
      w === "13thmonth" ||
      (w === "13th" && typed[i + 1] === "month"),
  );
  // "milktea after sahod" is about the milktea.
  if (at < 0 || typed.some((w) => NOT_INCOME.has(w) || EXPENSE.has(w))) {
    return null;
  }
  // "bawas sahod 500" is a cut. "sahod 18000 bawas tax" is still sahod.
  if (typed.slice(0, at).includes("bawas")) return null;
  const kind = INCOME.get(typed[at]) ?? "Salary";
  if (kind === "Salary" && typed.some((w) => NOT_MY_SALARY.has(w))) return null;
  return kind;
}

/** First guesses, used only until there is history to learn from. */
const EXPENSE = words({
  Food: "milktea kape coffee food lunch dinner breakfast almusal tanghalian hapunan merienda ulam kanin grocery groceries palengke jollibee mcdo inom",
  Transport: "jeep jeepney trike tricycle bus mrt lrt grab angkas joyride taxi fx gas parking toll pamasahe beep",
  Bills: "kuryente meralco tubig maynilad internet wifi rent renta upa",
  Health: "gamot medicine doctor dentist checkup vitamins",
  Shopping: "shopee lazada shoes sapatos damit clothes",
  Entertainment: "netflix spotify sine movie concert gala",
});

const ACCOUNT_LEAD = new Set(["sa", "via", "from", "to", "using", "gamit"]);
const COMMON = new Set(
  "the and for with new my ang mga para kay pang lang bayad binayaran bili binili".split(
    " ",
  ),
);
const TRANSFER =
  /\b(lipat|nilipat|transfer|withdraw)\b|^(\S*\d\S*\s+)?cash ?(in|out)\b|\bcash ?(in|out)(?=\s*($|₱|\d))/i;

const PRICE =
  /^(₱|php|p)?(\d{1,3}(?:,\d{3})+|0|[1-9]\d*)(?:\.(\d+))?(k)?(php|pesos?)?$/i;

function readPrice(token: string): { value: number; peso: boolean } | null {
  // Phone keyboards like to add a dot at the end.
  const match = PRICE.exec(token.replace(/^\(+|[.,;:!?)]+$/g, ""));
  if (!match) return null;
  const [, sign, whole, decimals = "", k, unit] = match;
  // Smaller than a centavo is a typo, not a price.
  if (decimals.length > (k ? 5 : 2)) return null;
  const pesos = Number(`${whole.replaceAll(",", "")}.${decimals}`);
  const value = Math.round(pesos * (k ? 100_000 : 100)) / 100;
  if (value <= 0 || value > MAX_AMOUNT) return null;
  return { value, peso: !!(sign || unit) };
}

const isItemWord = (word: string) =>
  [INCOME, EXPENSE, DAYS_AGO, COMMON].some((known) => known.has(word));

/** With an account named "Salary": true for "140 kape sa salary". */
const paysFrom = (typed: string[], at: number) =>
  ACCOUNT_LEAD.has(typed[at - 1]) || typed.some((w) => EXPENSE.has(w));

/**
 * The typed account: a full name first, then a first word only one has. A word
 * that is also an item ("grab" with a Grab Pay account) stays an item.
 */
function findAccount(tokens: string[], accounts: QuickAddContext["accounts"]) {
  const typed = tokens.map(plain);
  const only = (matches: QuickAddContext["accounts"]) =>
    matches.length === 1 ? matches[0].id : null;
  let best: {
    id: string;
    from: number;
    to: number;
    score: number;
    full: boolean;
  } | null = null;
  for (let from = 0; from < typed.length; from++) {
    let name = "";
    for (let to = from + 1; to <= typed.length; to++) {
      name += typed[to - 1];
      // A bare number is a price, never an account.
      if (name === "" || /^\d+$/.test(name)) continue;
      const full = only(accounts.filter((a) => plain(a.name) === name));
      const id =
        full ??
        (to === from + 1 &&
        (!isItemWord(name) || (INCOME.has(name) && paysFrom(typed, from)))
          ? only(
              accounts.filter(
                (a) => plain(a.name.trim().split(/\s+/)[0]) === name,
              ),
            )
          : null);
      const score = name.length + (full ? 1000 : 0);
      if (id && score >= (best?.score ?? 0)) {
        best = { id, from, to, score, full: !!full };
      }
    }
  }
  return best;
}

function guessCategory(
  title: string,
  type: TransactionType,
  history: QuickAddContext["history"],
): string | null {
  // The past entry sharing the most words wins. On a tie it is the one sharing
  // the earliest word, because the item is usually typed first, then the newest.
  const split = (text: string) =>
    text
      .split(/\s+/)
      .map(plain)
      .filter((w) => w !== "");
  const mine = split(title);
  const useful = new Set(mine.filter((w) => w.length > 2 && !COMMON.has(w)));
  let learned: { category: string | null; score: number } = {
    category: null,
    score: 0,
  };
  for (const h of history) {
    if (h.type !== type) continue;
    const shared = new Set(split(h.title).filter((w) => useful.has(w)));
    if (shared.size === 0) continue;
    const score = shared.size * 1000 - mine.findIndex((w) => shared.has(w));
    if (score > learned.score) learned = { category: h.category, score };
  }
  return learned.category;
}

/** What the user picked before for this same title, or null. */
function sameAsBefore(
  title: string,
  history: QuickAddContext["history"],
  isKnownExpense: boolean,
) {
  const same = history.filter(
    (h) => plain(h.title) !== "" && plain(h.title) === plain(title),
  );
  if (same.length === 0) return null;
  // One refund should not turn "lunch" into income, so a known expense word
  // counts as one more expense.
  const income = same.filter((h) => h.type === "income").length;
  const expense = same.length - income + (isKnownExpense ? 1 : 0);
  let type: TransactionType = income > expense ? "income" : "expense";
  if (income === expense && !isKnownExpense) type = same[0].type;
  return { type, category: same.find((h) => h.type === type)?.category };
}

export function parseQuickAdd(text: string, context: QuickAddContext): QuickAdd {
  const { accounts, history, lastAccountId, today } = context;
  let daysAgo = 0;
  // "1.5 k" is likely 1,500, but "500 k mama" can be "kay mama".
  const looseK = /\d\s+k(?=[.,;:!?)]*(\s|$))/i.test(text);
  let tokens = text
    .slice(0, MAX_LENGTH)
    .replace(/\b(\d{1,3})\s+days?\s+ago\b/i, (_, days) => {
      daysAgo = Number(days);
      return "";
    })
    .replace(/\bday before yesterday\b/i, "kamakalawa")
    .replace(/\blast night\b/i, "kagabi")
    .replace(
      /\bkahapon(g|\s+ng)\s+(umaga|tanghali|hapon|gabi)\b/i,
      "kahapon",
    )
    // "₱ 80", "80 pesos" and "1.5 k" are one price.
    .replace(/(^|\s)(₱|php|p)\s+(?=\d)/gi, "$1$2")
    .replace(/(\d)\s+(k|php|pesos?)(?=[.,;:!?)]*(\s|$))/gi, "$1$2")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const all = tokens.map(plain);
  const account = findAccount(tokens, accounts);
  let accountWord = "";
  if (account) {
    const from = account.from - (ACCOUNT_LEAD.has(all[account.from - 1]) ? 1 : 0);
    const rest = tokens.filter((_, i) => i < from || i >= account.to);
    const name = all.slice(account.from, account.to).join("");
    accountWord = name;
    // "salary 18000" with an account named "Salary" is about both, so the word
    // also stays as the title.
    const isAlsoItem = INCOME.has(name)
      ? !paysFrom(all, account.from)
      : isItemWord(name) &&
        !rest.some((t) => !readPrice(t) && !DAYS_AGO.has(plain(t)));
    if (!isAlsoItem) tokens = rest;
  }

  const other = account && findAccount(tokens, accounts);
  const maybeTransfer =
    !/\bfee\b/i.test(text) &&
    (TRANSFER.test(text) ||
      (!!other &&
        other.id !== account?.id &&
        all.some((w) => w === "to" || w === "from")));

  let date = addDays(today, -daysAgo);
  const day = tokens.findIndex((t) => DAYS_AGO.has(plain(t)));
  if (day >= 0) {
    date = addDays(today, -Number(DAYS_AGO.get(plain(tokens[day]))));
    tokens = tokens.filter((_, i) => i !== day);
  }

  // A number with a peso sign wins. Without one, the biggest is the likely price.
  const prices = tokens.flatMap((token, index) => {
    const price = readPrice(token);
    return price ? [{ ...price, index }] : [];
  });
  const signed = prices.filter((p) => p.peso);
  const options = signed.length > 0 ? signed : prices;
  const price = options.reduce<(typeof options)[number] | null>(
    (best, p) => (best && best.value >= p.value ? best : p),
    null,
  );
  if (price) tokens = tokens.filter((_, i) => i !== price.index);

  const typedTitle = tokens.join(" ");
  const title = (typedTitle.charAt(0).toUpperCase() + typedTitle.slice(1))
    .slice(0, LIMITS.title)
    // Do not leave half an emoji at the cut.
    .replace(/[\uD800-\uDBFF]$/, "")
    .trim();
  const income = incomeKind(tokens);
  // With an account named "Grab", "grab 200 pauwi" is still a ride.
  const known = [...tokens.map(plain), accountWord]
    .map((w) => EXPENSE.get(w))
    .find(Boolean);
  const same = sameAsBefore(title, history, !!known);
  const type = same?.type ?? (income ? "income" : "expense");
  const last = accounts.some((a) => a.id === lastAccountId)
    ? lastAccountId
    : null;

  return {
    amount: price?.value ?? null,
    title,
    type,
    category:
      same?.category ??
      guessCategory(title, type, history) ??
      (type === "income" ? income : known) ??
      "Other",
    date,
    accountId: account?.id ?? last,
    accountTyped: !!account,
    unsureAmount: options.length > 1 || looseK,
    maybeTransfer,
  };
}
