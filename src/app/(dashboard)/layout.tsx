import type { Metadata } from "next";
import "react-loading-skeleton/dist/skeleton.css";
import AppShell from "@/components/layout/AppShell";
import QueryProvider from "@/components/providers/QueryProvider";
import { AuthProvider } from "@/context/AuthProvider";
import { LiveStoreProvider } from "@/context/LiveStoreProvider";
import { appViewport } from "@/lib/viewport";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  alternates: { canonical: null },
};
export const viewport = appViewport;

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <QueryProvider>
      <AuthProvider>
        <LiveStoreProvider>
          <AppShell>{children}</AppShell>
        </LiveStoreProvider>
      </AuthProvider>
    </QueryProvider>
  );
}
