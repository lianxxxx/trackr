import type { Metadata } from "next";
import MoreView from "@/components/layout/MoreView";

export const metadata: Metadata = { title: "More" };

export default function Page() {
  return <MoreView />;
}
