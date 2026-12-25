import type { Metadata } from "next";
import InsightsView from "@/components/insights/InsightsView";

export const metadata: Metadata = { title: "AI Insights" };

export default function Page() {
  return <InsightsView />;
}
