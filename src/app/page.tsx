import Link from "next/link";
import Image from "next/image";
import ipadShot from "../../public/devices/ipad-air.webp";
import iphoneShot from "../../public/devices/iphone.webp";
import macbookShot from "../../public/devices/macbook.webp";
import LandingNav from "@/components/landing/LandingNav";
import FeatureShowcase from "@/components/landing/FeatureShowcase";
import Faq from "@/components/landing/Faq";
import FinalCta from "@/components/landing/FinalCta";
import { IoArrowForward, IoCheckmarkCircle } from "react-icons/io5";

export default function Home() {
  return (
    <div
      style={{ fontFamily: "var(--font-dm-sans)" }}
      className="min-h-screen bg-white dark:bg-slate-950 text-[#0f0f0f] dark:text-slate-50"
    >
      <LandingNav />
      <main>

      {/* Hero */}
      <section className="md:px-30 sm:px-10 px-5 pt-12 sm:pt-16 lg:pt-24 pb-16 flex flex-col lg:flex-row lg:items-center justify-between gap-14 lg:gap-12">
        <div className="max-w-3xl">
        <h1
          style={{ fontFamily: "var(--font-dm-serif)" }}
          className="md:text-6xl text-4xl sm:text-5xl leading-[1.08] tracking-tight text-balance text-[#0f0f0f] dark:text-slate-50 mb-6"
        >
          Know where your <br className="hidden sm:block" />
          <em className="text-title">money actually goes.</em>
        </h1>
        <p className="text-base font-light text-slate-500 dark:text-slate-400 leading-relaxed max-w-md lg:mb-10">
          A quiet, focused tool for tracking income, expenses, and goals. No
          distractions.
        </p>
        <div className="hidden lg:flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link
            href="/register"
            className="text-xs sm:text-sm font-medium text-white bg-brand rounded-full px-5 sm:px-8 py-2.5 sm:py-3 hover:bg-brand-hover transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
          >
            Start tracking
          </Link>
          <Link
            href="/demo"
            className="text-xs sm:text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap rounded-full py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          >
            Try the demo
          </Link>
          <Link
            href="#features"
            className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
          >
            <span className="flex items-center gap-1 py-1 text-sm">
              See what&apos;s inside <IoArrowForward className="w-4 h-4" />
            </span>
          </Link>
        </div>
        </div>

        {/* Device mockups */}
        <div className="relative shrink-0 self-center lg:self-auto lg:mr-8">
          <span className="absolute -top-10 -left-4 sm:-left-10 z-10 inline-flex -rotate-3 rounded-full bg-brand px-3 sm:px-4 py-1 sm:py-1.5 text-xs sm:text-sm font-medium text-white whitespace-nowrap">
            Every peso, in its place
            <span
              aria-hidden
              className="absolute -z-10 right-6 -bottom-1 h-3 w-3 rotate-45 rounded-[2px] bg-brand"
            />
          </span>
          <Image
            src={ipadShot}
            alt="Trackr dashboard on iPad"
            width={340}
            priority
            className="w-[230px] sm:w-[300px] lg:w-[340px] h-auto drop-shadow-xl"
          />
          <div className="absolute -bottom-6 -right-6 sm:-bottom-8 sm:-right-14 w-[90px] sm:w-[115px] lg:w-[130px]">
            <span className="absolute -top-7 -right-[12px] sm:-right-6 z-10 inline-flex rotate-3 rounded-full bg-brand px-[12px] py-1 text-[12px] font-medium text-white whitespace-nowrap">
              Goals
              <span
                aria-hidden
                className="absolute -z-10 left-3 -bottom-1 h-2.5 w-2.5 rotate-45 rounded-[2px] bg-brand"
              />
            </span>
            <Image
              src={iphoneShot}
              alt="Trackr goals on iPhone"
              width={130}
              priority
              className="w-full h-auto drop-shadow-xl"
            />
          </div>
        </div>

        {/* CTAs below the mockups on mobile */}
        <div className="flex lg:hidden flex-wrap items-center justify-center gap-x-4 gap-y-2 self-center">
          <Link
            href="/register"
            className="text-xs sm:text-sm font-medium text-white bg-brand rounded-full px-5 sm:px-8 py-2.5 sm:py-3 hover:bg-brand-hover transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
          >
            Start tracking
          </Link>
          <Link
            href="/demo"
            className="text-xs sm:text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap rounded-full py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          >
            Try the demo
          </Link>
          <Link
            href="#features"
            className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
          >
            <span className="flex items-center gap-1 py-1 text-sm">
              See what&apos;s inside <IoArrowForward className="w-4 h-4" />
            </span>
          </Link>
        </div>
      </section>

      {/* Trackr Info */}

      <div
        id="about"
        className="flex flex-col lg:flex-row lg:items-center justify-between gap-12 md:px-30 sm:px-10 px-5 md:pt-16 scroll-mt-24"
      >
        {/* MacBook mockup */}
        <div className="relative order-2 lg:order-1 self-center w-full max-w-[420px] sm:max-w-[500px] lg:max-w-[560px]">
          <span className="absolute -top-9 right-4 sm:right-10 z-10 inline-flex rotate-3 rounded-full bg-brand px-3 sm:px-4 py-1 sm:py-1.5 text-xs sm:text-sm font-medium text-white whitespace-nowrap">
            Ask where it went
            <span
              aria-hidden
              className="absolute -z-10 left-6 -bottom-1 h-3 w-3 rotate-45 rounded-[2px] bg-brand"
            />
          </span>
          <Image
            src={macbookShot}
            alt="Trackr AI insights on MacBook"
            width={560}
            className="w-full h-auto drop-shadow-xl"
          />
        </div>

        <div className="order-1 lg:order-2 max-w-md text-right pt-8 self-end lg:self-auto">
          <h2
            style={{ fontFamily: "var(--font-dm-serif)" }}
            className="md:text-6xl text-4xl sm:text-5xl leading-[1.08] tracking-tight text-title mb-6 text-balance"
          >
            Trackr <br className="hidden sm:block" />
            <em className=" text-[#0f0f0f]  dark:text-slate-50 ">without e.</em>
          </h2>

          <p className="text-sm font-light text-slate-500 dark:text-slate-400 leading-relaxed my-3">
            Log what comes in and what goes out, and see it all in one place,{" "}
            <span className="text-slate-600 dark:text-slate-300 font-medium">
              built for people who want clarity, not clutter.
            </span>
          </p>
        </div>
      </div>


      {/* Features */}
      <section
        id="features"
        className="md:px-30 sm:px-10 px-5 mt-32 md:mt-44 mb-24 md:mb-32 scroll-mt-24"
      >
        <div className="flex flex-col lg:flex-row gap-4 lg:gap-6">
          {/* What's inside */}
          <div className="relative lg:flex-[1.7] rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10">
            <h2
              style={{ fontFamily: "var(--font-dm-serif)" }}
              className="text-3xl sm:text-4xl md:text-5xl leading-[1.1] tracking-tight text-[#0f0f0f] dark:text-slate-50 mb-4 text-balance"
            >
              Everything you need to <br className="hidden sm:block" />
              <em className="text-title">stay in control.</em>
            </h2>
            <p className="text-sm font-light text-slate-500 dark:text-slate-400 leading-relaxed max-w-md mb-8">
              Log it, see it, understand it. Trackr keeps your income,
              expenses, and goals in one quiet place.
            </p>

            <p
              style={{ fontFamily: "var(--font-dm-serif)" }}
              className="text-xl sm:text-2xl tracking-tight text-[#0f0f0f] dark:text-slate-50 mb-4"
            >
              What&apos;s inside
            </p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
              {[
                "Track every peso",
                "Income vs expense charts",
                "Multiple accounts",
                "Spending breakdown",
                "Savings goals",
                "AI insights",
              ].map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-2.5 text-sm text-slate-600 dark:text-slate-300"
                >
                  <IoCheckmarkCircle className="w-4 h-4 shrink-0 text-blue-500" />
                  {item}
                </li>
              ))}
            </ul>

            {/* Binder rings */}
            <div
              aria-hidden
              className="hidden lg:flex absolute inset-y-0 right-0 z-10 translate-x-[calc(50%+0.75rem)] flex-col justify-evenly py-8"
            >
              {[0, 1, 2, 3, 4].map((i) => (
                <svg
                  key={i}
                  viewBox="0 0 64 24"
                  className="block h-6 w-16"
                  fill="none"
                >
                  <circle cx="8" cy="15" r="6.5" className="fill-blue-500" />
                  <circle cx="56" cy="15" r="6.5" className="fill-blue-700" />
                  <path
                    d="M8 15 Q32 5 56 15"
                    strokeWidth="9"
                    strokeLinecap="round"
                    className="stroke-blue-300"
                  />
                </svg>
              ))}
            </div>
          </div>

          {/* Free */}
          <div className="lg:flex-1 flex flex-col items-center justify-center text-center rounded-3xl bg-brand p-6 sm:p-10">
            <span className="relative inline-flex self-end mr-6 sm:mr-12 rotate-3 rounded-full bg-brand px-4 py-1.5 text-sm font-medium text-white">
              No subscriptions, ever
              <span
                aria-hidden
                className="absolute -z-10 left-6 -bottom-1 h-3 w-3 rotate-45 rounded-[2px] bg-brand"
              />
            </span>
            <p
              style={{ fontFamily: "var(--font-dm-serif)" }}
              className="text-6xl sm:text-7xl tracking-tight text-white mt-4 mb-6"
            >
              ₱0<span className="text-blue-100">.00</span>
            </p>
            <Link
              href="/register"
              className="inline-flex items-center justify-center gap-1 rounded-full bg-white px-8 py-3 text-sm font-medium text-blue-600 hover:bg-blue-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-blue-500"
            >
              Start tracking <IoArrowForward className="w-4 h-4" />
            </Link>
            <p className="text-xs text-white leading-relaxed mt-5 max-w-[14rem]">
              No data selling. Just a clean space to understand your finances.
            </p>
          </div>
        </div>
      </section>

      <FeatureShowcase />
      <Faq />
      <FinalCta />

      {/* Footer */}
      </main>
      <footer className="md:px-30 sm:px-10 px-5 py-6 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-center sm:justify-end gap-y-2 gap-x-4 text-center sm:text-right">
        <Link
          href="/privacy"
          className="py-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
        >
          Privacy
        </Link>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          © 2026 Trackr. All rights reserved.
        </p>
      </footer>
    </div>
  );
}
