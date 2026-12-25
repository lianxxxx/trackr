import {
  TbArrowsLeftRight,
  TbBulb,
  TbChartBar,
  TbTarget,
} from "react-icons/tb";
import ScoreRing from "@/components/insights/ScoreRing";
import IconTile from "@/components/ui/IconTile";
import type { InsightData } from "@/lib/insights";
import { card } from "@/lib/styles";

const bodyText = "text-sm text-slate-600 dark:text-slate-300 leading-relaxed";

function Section({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`${card} p-5`}>
      <div className="flex items-center gap-3 mb-3">
        <IconTile size="sm">{icon}</IconTile>
        <h3 className="text-sm font-semibold">{title}</h3>
      </div>
      {children}
    </section>
  );
}

function TipList({ tips }: { tips: string[] }) {
  return (
    <ol className="space-y-2.5">
      {tips.map((tip, i) => (
        <li key={i} className="flex items-start gap-2.5">
          <span
            aria-hidden
            className="mt-0.5 w-5 h-5 rounded-full bg-blue-50 dark:bg-blue-500/10 text-blue-500 flex items-center justify-center text-xs font-semibold shrink-0"
          >
            {i + 1}
          </span>
          <span className={bodyText}>{tip}</span>
        </li>
      ))}
    </ol>
  );
}

/** One full AI report. Used for the newest one and for each past one. */
export default function InsightReport({ data }: { data: InsightData }) {
  return (
    <div className="space-y-4">
      <section
        className={`${card} p-5 flex flex-col sm:flex-row items-center gap-6`}
      >
        <ScoreRing score={data.score} label={data.scoreLabel} />
        <div>
          <h3 className="font-serif text-xl mb-2">Your month</h3>
          <p className={bodyText}>{data.summary}</p>
        </div>
      </section>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Section icon={<TbChartBar size={16} />} title="Spending pattern">
          <p className={bodyText}>{data.spendingPattern}</p>
        </Section>
        <Section
          icon={<TbArrowsLeftRight size={16} />}
          title="Compared to last month"
        >
          <p className={bodyText}>{data.monthOverMonth}</p>
        </Section>
        <Section icon={<TbTarget size={16} />} title="Budget ideas">
          <TipList tips={data.budgetRecommendations} />
        </Section>
        <Section icon={<TbBulb size={16} />} title="Savings tips">
          <TipList tips={data.savingsTips} />
        </Section>
      </div>
    </div>
  );
}
