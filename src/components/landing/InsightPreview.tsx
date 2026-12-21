import { TbShieldCheck, TbToolsKitchen2 } from "react-icons/tb";

const tips = [
  { icon: TbToolsKitchen2, text: "Set a weekly food cap of ₱1,400" },
  { icon: TbShieldCheck, text: "Move ₱2,000 to your emergency fund on payday" },
];

export default function InsightPreview() {
  const score = 72;
  const radius = 26;
  const circumference = 2 * Math.PI * radius;

  return (
    <section className="md:px-30 sm:px-10 px-5 mb-24 md:mb-32">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-12">
        <div className="max-w-md">
          <h2
            style={{ fontFamily: "var(--font-dm-serif)" }}
            className="text-3xl sm:text-4xl md:text-5xl leading-[1.1] tracking-tight text-[#0f0f0f] dark:text-slate-50 mb-4 text-balance"
          >
            Your month, <em className="text-blue-400">in plain words.</em>
          </h2>
          <p className="text-sm font-light text-slate-500 dark:text-slate-400 leading-relaxed">
            Open Insights and Trackr tells you how this month went compared to
            last month, and what to try next.
          </p>
        </div>

        {/* Sample insight card */}
        <div className="relative w-full max-w-md self-center lg:self-auto lg:mr-8">
          <span className="absolute -top-4 right-6 z-10 inline-flex rotate-3 rounded-full bg-blue-400 px-3 sm:px-4 py-1 sm:py-1.5 text-xs sm:text-sm font-medium text-white whitespace-nowrap">
            Sample insight
            <span
              aria-hidden
              className="absolute -z-10 left-6 -bottom-1 h-3 w-3 rotate-45 rounded-[2px] bg-blue-400"
            />
          </span>

          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
            <div className="flex items-center gap-4 mb-5">
              <div className="relative h-16 w-16 shrink-0">
                <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90">
                  <circle
                    cx="32"
                    cy="32"
                    r={radius}
                    strokeWidth="6"
                    fill="none"
                    className="stroke-slate-100 dark:stroke-slate-800"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r={radius}
                    strokeWidth="6"
                    fill="none"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={circumference * (1 - score / 100)}
                    className="stroke-blue-500"
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-sm font-semibold text-slate-900 dark:text-slate-50">
                  {score}
                </span>
              </div>
              <p className="text-base font-medium text-slate-900 dark:text-slate-50">
                A good month
              </p>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-5">
              You spent ₱18,400 this month, about ₱2,100 less than last month.
              Food is still your biggest category at ₱6,250, mostly on
              weekends.
            </p>

            <ul className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
              {tips.map(({ icon: Icon, text }) => (
                <li
                  key={text}
                  className="flex items-center gap-3 py-3 text-sm text-slate-600 dark:text-slate-300"
                >
                  <span className="w-8 h-8 shrink-0 rounded-xl bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center text-blue-500">
                    <Icon size={16} aria-hidden />
                  </span>
                  {text}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
