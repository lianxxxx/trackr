import { TbChevronDown } from "react-icons/tb";
import { card, focusRing } from "@/lib/styles";

const faqs = [
  {
    q: "Is Trackr really free?",
    a: "Yes. There is no paid plan and no trial that runs out. Sign up and you get all of it.",
  },
  {
    q: "How does it get the number?",
    a: "It takes the money in the accounts you spend from, sets aside bills due before your next sahod and any savings you marked, then divides the rest by the days left. The full computation is one tap away.",
  },
  {
    q: "What if I don't have a fixed payday?",
    a: "Pick a date your money needs to last until. Freelancers, students, and anyone in between can use it that way.",
  },
  {
    q: "Does it connect to my bank or e\u2011wallet?",
    a: "No. You log entries yourself. It takes a little more effort, but you never hand over a bank login, and you notice your spending more when you type it in.",
  },
  {
    q: "What does the AI see?",
    a: "Nothing, until you tap Generate. Then it gets your totals per category for this month and last month. No names, titles, notes or utang.",
  },
  {
    q: "What currency does it use?",
    a: "Philippine peso only, for now.",
  },
];

export default function Faq() {
  return (
    <section id="faq" className="scroll-mt-24">
      <h2 className="mb-8 font-serif text-4xl leading-tight tracking-tight text-balance sm:text-5xl">
        Before you <em className="text-link">sign up.</em>
      </h2>
      <div className={`${card} divide-y divide-rule px-5 sm:px-7`}>
        {faqs.map(({ q, a }) => (
          <details key={q} className="group">
            <summary
              className={`flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 rounded-xl py-3 text-lg font-semibold [&::-webkit-details-marker]:hidden ${focusRing}`}
            >
              {q}
              <TbChevronDown
                aria-hidden
                size={20}
                className="shrink-0 text-soft transition-transform group-open:rotate-180"
              />
            </summary>
            <p className="max-w-prose pb-5 text-soft">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
