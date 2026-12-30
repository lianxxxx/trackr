"use client";

import WhereItWent from "@/components/insights/WhereItWent";
import s from "@/components/home/money.module.css";
import ErrorFallback from "@/components/ui/ErrorFallback";
import PageHeader from "@/components/ui/PageHeader";
import PageSkeleton from "@/components/ui/PageSkeleton";
import { useToday } from "@/hooks/useToday";
import { useTransactions } from "@/hooks/useTransactions";
import { copy } from "@/lib/copy";

/** `children` goes under the numbers: the AI part, or a note in the demo. */
export default function InsightsPage({
  children,
}: {
  children: (hasTransactions: boolean) => React.ReactNode;
}) {
  const { transactions, loading, failed, retry } = useTransactions();
  const today = useToday();
  if (failed) {
    return <ErrorFallback title="Couldn't load your insights" onRetry={retry} />;
  }
  if (loading) return <PageSkeleton />;
  const any = transactions.length > 0;
  return (
    <>
      <PageHeader title={copy.insights.title} description={copy.insights.subtitle} />
      {any ? (
        <WhereItWent transactions={transactions} today={today} />
      ) : (
        <p className={s.card}>{copy.insights.empty}</p>
      )}
      {children(any)}
    </>
  );
}
