import Link from "next/link";
import TrackrMark from "@/components/TrackrMark";
import { buttonClass } from "@/components/ui/Button";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { focusRing } from "@/lib/styles";

const link = `hidden rounded-full px-3 py-2 text-soft hover:text-ink md:block ${focusRing}`;

export default function LandingNav() {
  return (
    <header className="sticky top-0 z-50 px-4 pt-3 sm:px-8">
      <nav
        aria-label="Main"
        className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-2 gap-y-1 rounded-[1.75rem] bg-face py-2 pr-2 pl-5 shadow-raise"
      >
        <Link href="/" className={`flex items-center gap-2 rounded-full ${focusRing}`}>
          <TrackrMark className="h-6 w-auto text-blue-400" />
          <span className="font-serif text-2xl tracking-tight">Trackr</span>
        </Link>
        <div className="flex items-center gap-1 sm:gap-2">
          <a href="#features" className={link}>
            Features
          </a>
          <a href="#faq" className={link}>
            FAQ
          </a>
          <Link href="/demo" className={link}>
            Demo
          </Link>
          <ThemeToggle />
          <Link href="/login" className={buttonClass("secondary")}>
            Log in
          </Link>
        </div>
      </nav>
    </header>
  );
}
