import type { Metadata } from "next";
import BillsView from "@/components/bills/BillsView";

export const metadata: Metadata = { title: "Bills" };

export default function Page() {
  return <BillsView />;
}
