import Link from "next/link";
import { IoArrowForward } from "react-icons/io5";

export default function FinalCta() {
  return (
    <section className="md:px-30 sm:px-10 px-5 pt-8 pb-20 md:pb-28 flex flex-col sm:flex-row sm:items-center justify-between gap-6 sm:gap-8">
      <h2
        style={{ fontFamily: "var(--font-dm-serif)" }}
        className="text-3xl sm:text-4xl md:text-5xl leading-[1.1] tracking-tight text-[#0f0f0f] dark:text-slate-50 text-balance"
      >
        Your money, <em className="text-blue-400">clearly yours.</em>
      </h2>
      <Link
        href="/register"
        className="group shrink-0 w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-blue-500 px-6 py-3 sm:py-2.5 text-sm font-medium text-white hover:bg-blue-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
      >
        Start tracking
        <IoArrowForward className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5" />
      </Link>
    </section>
  );
}
