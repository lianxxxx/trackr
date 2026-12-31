import { useCopy } from "@/hooks/useCopy";
import type { InsightData } from "@/lib/insights";
import { card } from "@/lib/styles";

const bodyText = "leading-relaxed";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`${card} p-5`}>
      <h3 className="mb-2 font-serif text-xl">{title}</h3>
      {children}
    </section>
  );
}

function TipList({ tips }: { tips: string[] }) {
  return (
    <ol lang="en" className="list-decimal space-y-2 pl-5 marker:font-semibold marker:text-link">
      {tips.map((tip, i) => (
        <li key={i} className={bodyText}>
          {tip}
        </li>
      ))}
    </ol>
  );
}

/** One full AI report. Used for the newest one and for each past one. */
export default function InsightReport({ data }: { data: InsightData }) {
  const t = useCopy().ai;
  return (
    <div className="space-y-4">
      <section className={`${card} p-5`}>
        <p lang="en" className="font-serif text-2xl">
          {data.scoreLabel}: {data.score}
          <span className="text-soft">/100</span>
        </p>
        <p lang="en" className={`mt-2 ${bodyText}`}>{data.summary}</p>
      </section>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Section title={t.pattern}>
          <p lang="en" className={bodyText}>{data.spendingPattern}</p>
        </Section>
        <Section title={t.compared}>
          <p lang="en" className={bodyText}>{data.monthOverMonth}</p>
        </Section>
        <Section title={t.budget}>
          <TipList tips={data.budgetRecommendations} />
        </Section>
        <Section title={t.savings}>
          <TipList tips={data.savingsTips} />
        </Section>
      </div>
    </div>
  );
}
