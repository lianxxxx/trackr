import type { Metadata, Viewport } from "next";
import DemoProvider from "@/components/demo/DemoProvider";

export const metadata: Metadata = {
  title: "Demo",
  // Not for search until the demo has the whole app.
  robots: { index: false, follow: false },
  alternates: { canonical: null },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Android: keep the quick add line above the keyboard.
  interactiveWidget: "resizes-content",
};

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return (
    // The words here are Filipino, so screen readers should say them that way.
    <div lang="fil">
      <DemoProvider>{children}</DemoProvider>
    </div>
  );
}
