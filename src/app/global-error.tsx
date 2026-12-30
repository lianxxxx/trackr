"use client";

import { DM_Sans, DM_Serif_Display } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import Button, { buttonClass } from "@/components/ui/Button";
import MessagePage from "@/components/ui/MessagePage";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["400", "600"],
});
const dmSerif = DM_Serif_Display({
  variable: "--font-dm-serif",
  subsets: ["latin"],
  weight: "400",
});

// Replaces the root layout, so it applies the saved theme itself.
const themeScript = `try{if(localStorage.getItem("theme")==="dark")document.documentElement.classList.add("dark")}catch(e){}`;

export default function GlobalError({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <title>Something went wrong | Trackr</title>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className={`${dmSans.variable} ${dmSerif.variable} antialiased`}>
        <MessagePage
          title="Something went wrong"
          body="Trackr hit a problem. Try again, or head back home."
        >
          <Button onClick={() => retry()}>Try again</Button>
          <Link href="/" className={buttonClass("secondary")}>
            Back to home
          </Link>
        </MessagePage>
      </body>
    </html>
  );
}
