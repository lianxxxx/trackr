function Pill({
  children,
  className,
  tail,
}: {
  children: React.ReactNode;
  className: string;
  tail: string;
}) {
  return (
    <span
      style={{ fontFamily: "var(--font-dm-sans)" }}
      className={`absolute z-10 inline-flex rounded-full bg-blue-400 px-3 py-1 text-xs font-medium not-italic tracking-normal text-white whitespace-nowrap ${className}`}
    >
      {children}
      <span
        aria-hidden
        className={`absolute -z-10 -bottom-1 h-2.5 w-2.5 rotate-45 rounded-[2px] bg-blue-400 ${tail}`}
      />
    </span>
  );
}

export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="md:px-30 sm:px-10 px-5 mt-32 md:mt-44 scroll-mt-24"
    >
      <p
        style={{ fontFamily: "var(--font-dm-serif)" }}
        className="max-w-4xl text-4xl sm:text-5xl md:text-6xl leading-[1.5] sm:leading-[1.45] tracking-tight"
      >
        <span className="relative text-[#0f0f0f] dark:text-slate-50">
          Add your accounts.
          <Pill className="-top-6 right-0 rotate-3" tail="left-4">
            GCash, bank, cash
          </Pill>
        </span>{" "}
        <span className="relative text-[#0f0f0f] dark:text-slate-50">
          Log as you go.
          <Pill className="-top-6 right-2 -rotate-3" tail="right-4">
            Takes seconds
          </Pill>
        </span>{" "}
        <span className="relative">
          <em className="text-blue-400">See where it went.</em>
          <Pill className="-top-6 left-1/3 rotate-2" tail="left-4">
            Charts and AI insights
          </Pill>
        </span>
      </p>
    </section>
  );
}
