"use client";

import Link from "next/link";
import { useTheme } from "next-themes";
import { HiOutlineMoon, HiOutlineSun } from "react-icons/hi2";
import TrackrMark from "@/components/TrackrMark";
import { useMounted } from "@/hooks/useMounted";

export default function LandingNav() {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = useMounted() && resolvedTheme === "dark";
  const toggleTheme = () => setTheme(isDark ? "light" : "dark");

  return (
    <div className="sticky top-0 z-50 md:px-30 sm:px-10 px-5 pt-3 sm:pt-4">
    <nav className="flex flex-wrap items-center justify-between pl-5 sm:pl-6 pr-1.5 sm:pr-2.5 py-1.5 sm:py-2.5 rounded-[2rem] border border-slate-200/80 dark:border-slate-800 bg-white/70 dark:bg-slate-950/70 backdrop-blur-xl">
      <Link href="/" className="flex items-center gap-2 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950">
        <TrackrMark className="h-5 sm:h-6 w-auto text-blue-400" />
        <span
          style={{ fontFamily: "var(--font-dm-serif)" }}
          className="text-xl sm:text-2xl tracking-tight text-slate-900 dark:text-slate-50"
        >
          Trackr
        </span>
      </Link>
      <div className="flex items-center gap-0.5 sm:gap-2">
        <Link
          href="#about"
          className="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70 rounded-full px-3.5 py-1.5 transition-colors hidden md:block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
        >
          About
        </Link>
        <Link
          href="#features"
          className="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70 rounded-full px-3.5 py-1.5 transition-colors hidden md:block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
        >
          Features
        </Link>
        <Link
          href="#faq"
          className="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70 rounded-full px-3.5 py-1.5 transition-colors hidden md:block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
        >
          FAQ
        </Link>
        <Link
          href="/login"
          className="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70 rounded-full px-3.5 py-1.5 transition-colors hidden md:block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
        >
          Login
        </Link>
        <Link
          href="/login"
          className="hidden sm:block md:hidden text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70 rounded-full px-2.5 py-1.5 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
        >
          Login
        </Link>

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          className="group cursor-pointer md:mx-2 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
        >
          {/* Mobile: icon only, icons swap */}
          <span className="md:hidden relative flex items-center justify-center w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-transform duration-200 active:scale-90">
            <HiOutlineSun
              size={16}
              className={`absolute text-amber-500 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isDark ? "rotate-90 scale-50 opacity-0" : "rotate-0 scale-100 opacity-100"
              }`}
            />
            <HiOutlineMoon
              size={15}
              className={`absolute text-blue-400 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isDark ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-50 opacity-0"
              }`}
            />
          </span>

          {/* Desktop: segmented pill with gliding frosted knob */}
          <span className="hidden md:flex relative items-center p-0.5 rounded-full border border-slate-200 dark:border-slate-700/80">
            <span
              className={`absolute top-0.5 left-0.5 w-7 h-6 rounded-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isDark
                  ? "translate-x-7 bg-slate-700/80 ring-1 ring-white/10 shadow-[0_1px_3px_rgba(0,0,0,0.4)]"
                  : "translate-x-0 bg-white/90 ring-1 ring-black/5 shadow-[0_1px_3px_rgba(15,23,42,0.12)]"
              }`}
            />
            <span className="relative z-10 flex items-center justify-center w-7 h-6">
              <HiOutlineSun
                size={15}
                className={`transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isDark
                    ? "text-slate-500 rotate-0 scale-90 group-hover:text-slate-400"
                    : "text-amber-500 rotate-90 scale-100"
                }`}
              />
            </span>
            <span className="relative z-10 flex items-center justify-center w-7 h-6">
              <HiOutlineMoon
                size={14}
                className={`transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isDark
                    ? "text-blue-400 -rotate-12 scale-100"
                    : "text-slate-400 rotate-0 scale-90 group-hover:text-slate-500"
                }`}
              />
            </span>
          </span>
        </button>

        <Link
          href="/register"
          className="hidden sm:inline-flex text-xs sm:text-sm font-medium text-white bg-brand rounded-full px-4 sm:px-5 py-2 hover:bg-brand-hover transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
        >
          Get started
        </Link>
        <Link
          href="/login"
          className="sm:hidden text-xs font-medium text-white bg-brand rounded-full px-4 py-2 hover:bg-brand-hover transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
        >
          Login
        </Link>
      </div>
    </nav>
    </div>
  );
}
