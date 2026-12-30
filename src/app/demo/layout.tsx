import type { Metadata } from "next";
import "react-loading-skeleton/dist/skeleton.css";
import DemoBar from "@/components/demo/DemoBar";
import DemoProvider from "@/components/demo/DemoProvider";
import AppShell from "@/components/layout/AppShell";
import QueryProvider from "@/components/providers/QueryProvider";
import { appViewport } from "@/lib/viewport";

export const metadata: Metadata = {
  title: "Demo",
  // Not for search until the demo has the whole app.
  robots: { index: false, follow: false },
  alternates: { canonical: null },
};
export const viewport = appViewport;

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return (
    <QueryProvider>
      <DemoProvider>
        <DemoBar />
        <AppShell>{children}</AppShell>
      </DemoProvider>
    </QueryProvider>
  );
}
