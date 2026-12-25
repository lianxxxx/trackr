"use client";

import dynamic from "next/dynamic";
import Skeleton from "react-loading-skeleton";
import RecentTransactions from "@/components/dashboard/RecentTransactions";
import StatsCards from "@/components/dashboard/StatsCards";
import DashboardSkeleton from "@/components/skeletons/DashboardSkeleton";
import ErrorFallback from "@/components/ui/ErrorFallback";
import PageHeader from "@/components/ui/PageHeader";
import { useAuth } from "@/context/AuthContext";
import { useAccounts } from "@/hooks/useAccounts";
import { useTransactions } from "@/hooks/useTransactions";
import { card } from "@/lib/styles";

const ChartSkeleton = () => (
  <div className={`${card} p-6`}>
    <Skeleton height={20} width={160} />
    <Skeleton height={250} className="mt-6" />
  </div>
);

// Charts are heavy, so they load after the numbers.
const IncomeExpenseChart = dynamic(
  () => import("@/components/dashboard/IncomeExpenseChart"),
  { ssr: false, loading: ChartSkeleton },
);
const SpendingBreakdown = dynamic(
  () => import("@/components/dashboard/SpendingBreakdown"),
  { ssr: false, loading: ChartSkeleton },
);

export default function DashboardView() {
  const { displayName } = useAuth();
  const { transactions, loading, failed, retry } = useTransactions();
  const accounts = useAccounts();

  if (failed || accounts.failed) {
    return (
      <ErrorFallback
        title="Couldn't load your dashboard"
        onRetry={() => {
          retry();
          accounts.retry();
        }}
      />
    );
  }
  if (loading || accounts.loading) return <DashboardSkeleton />;

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${displayName}!`}
        description="Here's where your money went."
      />
      <div className="flex flex-col gap-4">
        <StatsCards transactions={transactions} accounts={accounts.accounts} />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <IncomeExpenseChart transactions={transactions} />
          <SpendingBreakdown transactions={transactions} />
        </div>
        <RecentTransactions transactions={transactions} />
      </div>
    </div>
  );
}
