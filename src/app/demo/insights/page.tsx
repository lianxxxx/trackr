"use client";

import InsightsPage from "@/components/insights/InsightsPage";
import { useCopy } from "@/hooks/useCopy";

export default function Page() {
  const copy = useCopy();
  return (
    <InsightsPage>
      {() => (
        <p className="mt-6 max-w-prose text-soft">
          {copy.insights.demo}
        </p>
      )}
    </InsightsPage>
  );
}
