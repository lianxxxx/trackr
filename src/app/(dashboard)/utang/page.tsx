import type { Metadata } from "next";
import UtangView from "@/components/utang/UtangView";

export const metadata: Metadata = { title: "Debts" };

export default function Page() {
  return <UtangView />;
}
