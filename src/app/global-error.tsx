"use client";

import { DM_Sans } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import TrackrMark from "@/components/TrackrMark";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["400", "500"],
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
      <body className={`${dmSans.variable} antialiased`}>
        <div className="min-h-screen flex flex-col items-center justify-center gap-6 px-6 bg-slate-50 dark:bg-slate-950">
          <TrackrMark className="h-12 w-auto text-blue-400" />

          <div className="flex flex-col items-center gap-6">
            <div className="text-center space-y-2 max-w-sm">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50">
                Something went wrong
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Trackr hit a problem. Try again, or head back home.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => retry()}
                className="inline-flex items-center justify-center bg-blue-500 hover:bg-blue-600 text-white text-sm font-medium px-5 py-2.5 rounded-full transition-colors cursor-pointer"
              >
                Try again
              </button>
              <Link
                href="/"
                className="inline-flex items-center justify-center text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-50 px-4 py-2.5 rounded-full transition-colors"
              >
                Back to home
              </Link>
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}
