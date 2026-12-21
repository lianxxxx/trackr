import Image, { type StaticImageData } from "next/image";
import dashboardIpad from "../../../public/features/framed/dashboard-ipad.webp";
import dashboardPhone from "../../../public/features/framed/dashboard-phone.webp";
import dashboardChartsPhone from "../../../public/features/framed/dashboard-charts-phone.webp";
import transactionsPhone from "../../../public/features/framed/transactions-phone.webp";
import addTransactionPhone from "../../../public/features/framed/add-transaction-phone.webp";
import transactionsDarkPhone from "../../../public/features/framed/transactions-dark-phone.webp";
import goalsIpad from "../../../public/features/framed/goals-ipad.webp";
import goalsPhone from "../../../public/features/framed/goals-phone.webp";
import addGoalPhone from "../../../public/features/framed/add-goal-phone.webp";
import accountsPhone from "../../../public/features/framed/accounts-phone.webp";
import accountsEwalletPhone from "../../../public/features/framed/accounts-ewallet-phone.webp";
import addAccountPhone from "../../../public/features/framed/add-account-phone.webp";

type Shot = { src: StaticImageData; alt: string };
type Feature = {
  title: string;
  body: string;
  pill: string;
  // ipad: iPad back-left, two phones overlapping its right side. phones: three overlapping phones.
  layout: "ipad" | "phones";
  shots: [Shot, Shot, Shot];
};

const features: Feature[] = [
  {
    title: "Your whole month, one screen.",
    pill: "₱6,981 left this month",
    body: "Balance, money in, money out, and a chart that shows the trend.",
    layout: "ipad",
    shots: [
      { src: dashboardIpad, alt: "Trackr dashboard on iPad" },
      { src: dashboardPhone, alt: "Trackr dashboard on phone" },
      { src: dashboardChartsPhone, alt: "Income and spending charts on phone" },
    ],
  },
  {
    title: "Log it in seconds.",
    pill: "Done in seconds",
    body: "Amount, category, done. Every entry lands in one clean list.",
    layout: "phones",
    shots: [
      { src: addTransactionPhone, alt: "Adding a transaction" },
      { src: transactionsDarkPhone, alt: "Transactions list in dark mode" },
      { src: transactionsPhone, alt: "Transactions list" },
    ],
  },
  {
    title: "Save for something real.",
    pill: "34% to Japan",
    body: "Set a target and a date. Watch the bar fill up as you add to it.",
    layout: "ipad",
    shots: [
      { src: goalsIpad, alt: "Savings goals on iPad" },
      { src: goalsPhone, alt: "Savings goals on phone" },
      { src: addGoalPhone, alt: "Adding a savings goal" },
    ],
  },
  {
    title: "Every wallet in one place.",
    pill: "4 wallets, 1 total",
    body: "GCash, bank, cash, credit card. Each one keeps its own balance.",
    layout: "phones",
    shots: [
      { src: accountsEwalletPhone, alt: "E-wallet accounts" },
      { src: accountsPhone, alt: "All accounts with total balance" },
      { src: addAccountPhone, alt: "Adding an account" },
    ],
  },
];

// Where each of the 3 shots sits. Lower z is further back.
const positions = {
  ipad: [
    "left-1/2 -translate-x-1/2 top-[8%] w-[74%] z-0",
    "left-[5%] bottom-[4%] w-[23%] -rotate-[8deg] z-10",
    "right-[5%] bottom-[4%] w-[23%] rotate-[8deg] z-10",
  ],
  phones: [
    "left-[13%] top-[17%] w-[27%] -rotate-[9deg] z-10",
    "left-1/2 -translate-x-1/2 top-[6%] w-[30%] z-20",
    "right-[13%] top-[17%] w-[27%] rotate-[9deg] z-10",
  ],
};

function Device({ shot, className }: { shot: Shot; className: string }) {
  return (
    <Image
      src={shot.src}
      alt={shot.alt}
      sizes="(min-width: 640px) 330px, 85vw"
      className={`absolute h-auto drop-shadow-xl ${className}`}
    />
  );
}

export default function FeatureShowcase() {
  return (
    <section className="md:px-30 sm:px-10 px-5 mb-24 md:mb-32">
      <h2
        style={{ fontFamily: "var(--font-dm-serif)" }}
        className="text-3xl sm:text-4xl md:text-5xl leading-[1.1] tracking-tight text-[#0f0f0f] dark:text-slate-50 mb-4 text-balance text-center"
      >
        A look <em className="text-blue-400">inside.</em>
      </h2>
      <p className="text-sm font-light text-slate-500 dark:text-slate-400 leading-relaxed max-w-md mx-auto mb-10 text-center">
        The screens you&apos;ll use every day.
      </p>
      <ul className="flex gap-4 lg:gap-6 overflow-x-auto snap-x snap-mandatory pb-4 [scrollbar-width:thin]">
        {features.map((f) => (
          <li
            key={f.title}
            className="w-[85%] sm:w-[380px] shrink-0 snap-start rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 sm:p-4"
          >
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-slate-50 dark:bg-slate-800/50">
              <span className="absolute top-3 left-3 z-30 inline-flex -rotate-3 rounded-full bg-blue-400 px-3 py-1 text-xs font-medium text-white whitespace-nowrap">
                {f.pill}
                <span
                  aria-hidden
                  className="absolute -z-10 left-4 -bottom-1 h-2.5 w-2.5 rotate-45 rounded-[2px] bg-blue-400"
                />
              </span>
              {f.shots.map((shot, i) => (
                <Device
                  key={shot.alt}
                  shot={shot}
                  className={positions[f.layout][i]}
                />
              ))}
            </div>
            <div className="px-2 pt-5 pb-3">
              <h3
                style={{ fontFamily: "var(--font-dm-serif)" }}
                className="text-lg tracking-tight text-[#0f0f0f] dark:text-slate-50 mb-1.5"
              >
                {f.title}
              </h3>
              <p className="text-sm font-light text-slate-500 dark:text-slate-400 leading-relaxed">
                {f.body}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
