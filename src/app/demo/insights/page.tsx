"use client";

import InsightsPage from "@/components/insights/InsightsPage";
import { copy } from "@/lib/copy";

export default function Page() {
  return (
    <InsightsPage>
      {() => (
        <p lang="fil" className="mt-6 max-w-prose text-soft">
          {copy.insights.demo}
        </p>
      )}
    </InsightsPage>
  );
}
