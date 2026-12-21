"use client";

import Link from "next/link";
import TrackrMark from "@/components/TrackrMark";

export default function Error({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-6 px-6 bg-slate-50 dark:bg-slate-950">
      <TrackrMark className="h-12 w-auto text-blue-400" />

      <div className="flex flex-col items-center gap-6">
        <div className="text-center space-y-2 max-w-sm">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50">
            Something went wrong
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            This page didn&apos;t load. Try again, or head back home.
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
  );
}
