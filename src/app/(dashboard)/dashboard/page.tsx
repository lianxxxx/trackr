import type { Metadata } from "next";
import HomeView from "@/components/home/HomeView";

export const metadata: Metadata = { title: "Dashboard" };

export default function Page() {
  return <HomeView />;
}
