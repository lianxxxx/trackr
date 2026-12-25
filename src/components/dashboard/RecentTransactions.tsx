import Link from "next/link";
import TransactionAmount from "@/components/transactions/TransactionAmount";
import { transactionIcon } from "@/components/ui/categoryIcons";
import EmptyState from "@/components/ui/EmptyState";
import IconTile from "@/components/ui/IconTile";
import { formatDate } from "@/lib/dates";
import { card, focusRing, muted } from "@/lib/styles";
import type { Transaction } from "@/lib/types";

export default function RecentTransactions({
  transactions,
}: {
  transactions: Transaction[];
}) {
  return (
    <section className={`${card} overflow-hidden`}>
      <div className="flex items-center justify-between px-4 sm:px-6 pt-6 pb-4">
        <h2 className="font-serif text-xl">Recent transactions</h2>
        <Link
          href="/transactions"
          className={`rounded-full text-sm font-medium text-blue-500 hover:text-blue-600 ${focusRing}`}
        >
          View all
        </Link>
      </div>
      {transactions.length === 0 ? (
        <EmptyState
          title="No transactions yet"
          description="Add your first one from the Transactions page."
        />
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
          {transactions.slice(0, 5).map((t) => (
            <li
              key={t.id}
              className="flex items-center gap-3 px-4 sm:px-6 py-3.5"
            >
              <IconTile size="sm">{transactionIcon(t.category)}</IconTile>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate">{t.title}</p>
                <p className={`text-xs truncate ${muted}`}>
                  {t.category} · {formatDate(t.date)}
                </p>
              </div>
              <TransactionAmount transaction={t} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
