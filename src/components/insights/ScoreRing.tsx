const RADIUS = 54;
const LENGTH = 2 * Math.PI * RADIUS;

export default function ScoreRing({
  score,
  label,
}: {
  score: number;
  label: string;
}) {
  return (
    <div className="flex flex-col items-center gap-2 shrink-0">
      <div className="relative flex items-center justify-center">
        <svg width={130} height={130} className="-rotate-90" aria-hidden>
          <circle
            cx={65}
            cy={65}
            r={RADIUS}
            fill="none"
            strokeWidth={10}
            className="stroke-slate-200 dark:stroke-slate-700"
          />
          <circle
            cx={65}
            cy={65}
            r={RADIUS}
            fill="none"
            strokeWidth={10}
            strokeLinecap="round"
            strokeDasharray={LENGTH}
            strokeDashoffset={LENGTH * (1 - score / 100)}
            className="stroke-blue-500"
          />
        </svg>
        <p className="absolute flex flex-col items-center">
          <span className="text-3xl font-semibold">{score}</span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            /100
          </span>
        </p>
      </div>
      <p className="text-sm font-semibold text-blue-500">{label}</p>
    </div>
  );
}
