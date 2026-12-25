"use client";

import Link from "next/link";
import {
  TbChevronDown,
  TbRefresh,
  TbShoppingCart,
  TbTrendingUp,
  TbWallet,
} from "react-icons/tb";
import InsightReport from "@/components/insights/InsightReport";
import InsightsSkeleton from "@/components/skeletons/InsightsSkeleton";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import ErrorFallback from "@/components/ui/ErrorFallback";
import FormError from "@/components/ui/FormError";
import IconTile from "@/components/ui/IconTile";
import PageHeader from "@/components/ui/PageHeader";
import { useInsights } from "@/hooks/useInsights";
import { useTransactions } from "@/hooks/useTransactions";
import { formatDateTime, monthKey, todayISO } from "@/lib/dates";
import { formatPeso } from "@/lib/money";
import { inMonth, totals } from "@/lib/stats";
import { card, focusRing, muted } from "@/lib/styles";

export default function InsightsView() {
  const { transactions, loading, failed, retry } = useTransactions();
  const { history, generate } = useInsights();

  if (failed) {
    return <ErrorFallback title="Couldn't load your insights" onRetry={retry} />;
  }

  const month = totals(inMonth(transactions, monthKey(todayISO())));
  const stats = [
    { label: "Income", value: month.income, icon: <TbTrendingUp size={16} /> },
    {
      label: "Expenses",
      value: month.expenses,
      icon: <TbShoppingCart size={16} />,
    },
    { label: "Net", value: month.net, icon: <TbWallet size={16} /> },
  ];
  const [latest, ...older] = history.data ?? [];
  const hasTransactions = transactions.length > 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Insights"
        description="A short read on your month, with a few tips."
      />

      <dl className="grid grid-cols-3 gap-2 sm:gap-4">
        {stats.map(({ label, value, icon }) => (
          <div key={label} className={`${card} p-3 sm:p-5 min-w-0`}>
            <IconTile size="sm">{icon}</IconTile>
            <dt className={`text-xs mt-3 ${muted}`}>{label}</dt>
            <dd className="text-sm sm:text-xl font-semibold tabular-nums wrap-anywhere">
              {loading ? "..." : formatPeso(value)}
            </dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-col items-center gap-3">
        <Button
          className="w-full sm:w-auto px-6 py-3"
          disabled={generate.isPending || loading || !hasTransactions}
          onClick={() => generate.mutate()}
        >
          {generate.isPending && (
            <TbRefresh size={16} className="animate-spin" aria-hidden />
          )}
          {generate.isPending
            ? "Reading your month..."
            : latest
              ? "Generate again"
              : "Generate insights"}
        </Button>
        <p className={`text-xs text-center max-w-sm ${muted}`}>
          Sends only your totals per category to an AI model.{" "}
          <Link
            href="/privacy#ai"
            className={`underline underline-offset-2 rounded ${focusRing}`}
          >
            How this works
          </Link>
        </p>
      </div>

      <FormError message={generate.error?.message} />

      {generate.isPending || history.isPending ? (
        <div role="status" aria-label="Loading insights">
          <InsightsSkeleton />
        </div>
      ) : history.isError ? (
        <FormError message="Couldn't load your past insights. Refresh to try again." />
      ) : latest ? (
        <div className="space-y-3">
          <p className={`text-xs ${muted}`}>
            Made {formatDateTime(latest.createdAt)}. AI can be wrong, so treat
            this as a starting point and not financial advice.
          </p>
          <InsightReport data={latest.data} />
        </div>
      ) : (
        <div className={card}>
          <EmptyState
            title="No insights this month"
            description={
              hasTransactions
                ? "Generate one to see how your month looks."
                : "Add a few transactions first, then come back."
            }
          />
        </div>
      )}

      {older.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-serif text-2xl">Earlier this month</h2>
          {older.map((entry) => (
            <details key={entry.id} className={`group ${card}`}>
              <summary
                className={`flex cursor-pointer list-none items-center gap-4 px-5 py-4 rounded-2xl [&::-webkit-details-marker]:hidden ${focusRing}`}
              >
                <span className="text-2xl font-semibold text-blue-500 tabular-nums">
                  {entry.data.score}
                </span>
                <span className="flex-1">
                  <span className="block text-sm font-semibold">
                    {entry.data.scoreLabel}
                  </span>
                  <span className={`text-xs ${muted}`}>
                    {formatDateTime(entry.createdAt)}
                  </span>
                </span>
                <TbChevronDown
                  size={16}
                  aria-hidden
                  className={`transition-transform group-open:rotate-180 ${muted}`}
                />
              </summary>
              <div className="px-3 sm:px-5 pb-5">
                <InsightReport data={entry.data} />
              </div>
            </details>
          ))}
        </section>
      )}
    </div>
  );
}
