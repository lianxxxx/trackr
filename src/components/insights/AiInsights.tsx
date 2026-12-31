"use client";

import Link from "next/link";
import { TbChevronDown, TbRefresh } from "react-icons/tb";
import InsightReport from "@/components/insights/InsightReport";
import Button from "@/components/ui/Button";
import FormError from "@/components/ui/FormError";
import { useInsights } from "@/hooks/useInsights";
import { useCopy } from "@/hooks/useCopy";
import { formatDateTime } from "@/lib/dates";
import { card, focusRing, muted } from "@/lib/styles";

/** The AI's short read on the month. Not in the demo, because it needs a login. */
export default function AiInsights({ hasTransactions }: { hasTransactions: boolean }) {
  const t = useCopy().ai;
  const { history, generate } = useInsights();
  const [latest, ...older] = history.data ?? [];
  const code = generate.error?.message as keyof typeof t.errors | undefined;
  const problem = code && (t.errors[code] ?? t.errors.failed);

  return (
    <section className="mt-8 grid gap-5">
      <h2 className="font-serif text-3xl">{t.title}</h2>
      <div className="flex flex-col items-start gap-3">
        <Button
          className="w-full sm:w-auto px-6 py-3"
          disabled={generate.isPending || !hasTransactions}
          onClick={() => generate.mutate()}
        >
          {generate.isPending && (
            <TbRefresh size={16} className="animate-spin" aria-hidden />
          )}
          {generate.isPending
            ? t.working
            : latest
              ? t.again
              : t.start}
        </Button>
        <p className={`text-sm max-w-md ${muted}`}>
          {t.sends}{" "}
          <Link
            href="/privacy#ai"
            className={`underline underline-offset-2 rounded ${focusRing}`}
          >
            {t.how}
          </Link>
        </p>
      </div>

      <FormError message={problem} />

      {generate.isPending || history.isPending ? (
        <div role="status" className="h-48 animate-pulse rounded-2xl bg-well">
          <span className="sr-only">{t.loading}</span>
        </div>
      ) : history.isError ? (
        <FormError message={t.pastFailed} />
      ) : latest ? (
        <div className="space-y-3">
          <p className={`text-sm ${muted}`}>
            {t.made(formatDateTime(latest.createdAt))}
          </p>
          <InsightReport data={latest.data} />
        </div>
      ) : (
        <p className={`${card} p-5`}>
          {hasTransactions
            ? t.none
            : t.noEntries}
        </p>
      )}

      {older.length > 0 && (
        <section className="space-y-3">
          <h3 className="font-serif text-2xl">{t.earlier}</h3>
          {older.map((entry) => (
            <details key={entry.id} className={`group ${card}`}>
              <summary
                className={`flex cursor-pointer list-none items-center gap-4 px-5 py-4 rounded-2xl [&::-webkit-details-marker]:hidden ${focusRing}`}
              >
                <span className="text-2xl font-semibold text-link tabular-nums">
                  {entry.data.score}
                </span>
                <span className="flex-1">
                  <span className="block text-sm font-semibold">
                    {entry.data.scoreLabel}
                  </span>
                  <span className={`text-sm ${muted}`}>
                    {formatDateTime(entry.createdAt)}
                  </span>
                </span>
                <TbChevronDown
                  size={16}
                  aria-hidden
                  className={`transition-transform group-open:rotate-180 ${muted}`}
                />
              </summary>
              <div className="px-3 sm:px-5 pb-5">
                <InsightReport data={entry.data} />
              </div>
            </details>
          ))}
        </section>
      )}
    </section>
  );
}
