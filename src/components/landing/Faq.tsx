import { IoChevronDown } from "react-icons/io5";

const faqs = [
  {
    q: "Is Trackr really free?",
    a: "Yes. There is no paid plan and no trial that runs out. Sign up and you get all of it.",
  },
  {
    q: "Does it connect to my bank or e\u2011wallet?",
    a: "No. You log entries yourself. It takes a little more effort, but you never hand over a bank login, and you notice your spending more when you type it in.",
  },
  {
    q: "What currency does it use?",
    a: "Philippine peso only, for now.",
  },
  {
    q: "Can I track more than one account?",
    a: "Yes. Add every bank, e-wallet, cash stash or credit card you use. Link a transaction to an account and its balance updates by itself.",
  },
  {
    q: "How do the AI insights work?",
    a: "When you tap Generate, Trackr sends your totals per category for this month and last month to an AI model. No names, titles or notes. You get back a short summary, how this month compares to last, and a few tips.",
  },
  {
    q: "Is there an app to download?",
    a: "No download needed. Trackr runs in your browser, on your phone or your laptop.",
  },
];

export default function Faq() {
  return (
    <section
      id="faq"
      className="md:px-30 sm:px-10 px-5 mb-24 md:mb-32 scroll-mt-24"
    >
      <div>
        <h2
          style={{ fontFamily: "var(--font-dm-serif)" }}
          className="text-3xl sm:text-4xl md:text-5xl leading-[1.1] tracking-tight text-[#0f0f0f] dark:text-slate-50 mb-4 text-balance text-center"
        >
          Before you <em className="text-blue-400">sign up.</em>
        </h2>
        <p className="text-sm font-light text-slate-500 dark:text-slate-400 leading-relaxed max-w-md mx-auto mb-10 text-center">
          Quick answers to what people usually ask first.
        </p>

        <div className="space-y-3">
          {faqs.map(({ q, a }) => (
            <details
              key={q}
              className="group rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white/70 dark:bg-slate-950/70 px-5 sm:px-6"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-base font-medium text-slate-900 dark:text-slate-50 rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950 [&::-webkit-details-marker]:hidden">
                {q}
                <IoChevronDown
                  aria-hidden
                  className="h-4 w-4 shrink-0 text-slate-400 transition-transform duration-300 group-open:rotate-180"
                />
              </summary>
              <p className="pb-4 pr-9 text-sm font-light text-slate-500 dark:text-slate-400 leading-relaxed">
                {a}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
