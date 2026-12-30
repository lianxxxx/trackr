"use client";

import AiInsights from "@/components/insights/AiInsights";
import InsightsPage from "@/components/insights/InsightsPage";

export default function InsightsView() {
  return (
    <InsightsPage>
      {(hasTransactions) => <AiInsights hasTransactions={hasTransactions} />}
    </InsightsPage>
  );
}
