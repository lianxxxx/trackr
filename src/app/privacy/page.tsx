import type { Metadata } from "next";
import Link from "next/link";
import TrackrMark from "@/components/TrackrMark";
import { focusRing } from "@/lib/styles";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Trackr keeps, what it shares, and how to delete it.",
  alternates: { canonical: "/privacy" },
};

const sections = [
  {
    id: "keep",
    title: "What Trackr keeps",
    body: [
      "Your name, your email, and what you type in: transactions, accounts, goals, bills, debts, transfers between your accounts, your payday, and the AI insights you generate.",
      "Your password is stored only as a scrambled hash. Nobody can read it, including me.",
      "Trackr never asks for a bank login, a card number, or an e-wallet PIN. Please don't type those into notes.",
      "A debt can include someone else's name. A nickname is enough. Only your login can see it in the app. When you tap Remind, Trackr writes the message and you decide where to send it. Trackr never contacts anyone.",
    ],
  },
  {
    id: "where",
    title: "Where it lives",
    body: [
      "Your data is stored with Supabase, and the site runs on Vercel. The database only lets your own login read your rows. I run Trackr, so I can reach the database when something needs fixing.",
      "There are no ads and no trackers, and your data is never sold.",
    ],
  },
  {
    id: "ai",
    title: "What the AI sees",
    body: [
      "Nothing, until you tap Generate. Then Trackr sends your income and expense totals per category, for this month and last month, to a few free AI models through OpenRouter.",
      "Your name, email, transaction titles, notes, account balances, bills and the names in your debts are not sent. If you make your own category, its name is part of the totals.",
      "Free AI models may keep or learn from what they receive. If you'd rather not share even the totals, skip Insights. Everything else works without it.",
    ],
  },
  {
    id: "browser",
    title: "What stays in your browser",
    body: [
      "Your login session, your light or dark theme, your language, and whether the sidebar is collapsed. Logging out clears the session.",
      "So Trackr can open without signal, your browser also keeps a copy of the data it last loaded, and the entries that were not sent yet. This copy is not locked with its own password, so anyone who can use your unlocked phone could see it. Logging out deletes it. If your login ends by itself, only the unsent entries stay, for when you log in again.",
      "The demo uses made-up data. What you type there stays in that tab and is gone when you refresh.",
    ],
  },
  {
    id: "delete",
    title: "Taking it back",
    body: [
      "In Settings you can export your transactions, bills, debts and transfers as CSV files, or delete your account. Deleting removes your login and everything you saved right away. Database backups may hold a copy for a short time after.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <main className="min-h-dvh text-ink px-5 py-12 sm:py-20">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/"
          className={`inline-flex items-center gap-2 rounded-lg ${focusRing}`}
        >
          <TrackrMark className="h-6 w-auto text-blue-400" />
          <span className="font-serif text-2xl tracking-tight">Trackr</span>
        </Link>
        <h1 className="font-serif text-4xl sm:text-5xl tracking-tight mt-10">
          Your money, <em className="text-link">your business.</em>
        </h1>
        <p className="text-sm text-soft mt-4">
          Last updated December 30, 2026
        </p>
        {sections.map(({ id, title, body }) => (
          <section key={id} id={id} className="mt-10 scroll-mt-8">
            <h2 className="font-serif text-2xl tracking-tight mb-3">{title}</h2>
            <div className="space-y-3 text-base text-soft leading-relaxed">
              {body.map((text) => (
                <p key={text}>{text}</p>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
