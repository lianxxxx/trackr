import Link from "next/link";
import { TbCheck } from "react-icons/tb";
import homeLaptopDark from "../../public/screens/home-laptop-dark.webp";
import homeLaptopLight from "../../public/screens/home-laptop-light.webp";
import homePhoneDark from "../../public/screens/home-phone-dark.webp";
import homePhoneLight from "../../public/screens/home-phone-light.webp";
import Bubble from "@/components/landing/Bubble";
import Cta from "@/components/landing/Cta";
import Faq from "@/components/landing/Faq";
import FeatureShowcase from "@/components/landing/FeatureShowcase";
import LandingNav from "@/components/landing/LandingNav";
import Shot from "@/components/landing/Shot";
import { buttonClass } from "@/components/ui/Button";
import { card, focusRing } from "@/lib/styles";

const INSIDE = [
  "One number for today",
  "Petsa de peligro warning",
  "One line entries",
  "Bills with calendar reminders",
  "Utang, both ways",
  "Bank, e-wallet, cash, credit",
  "Savings goals",
  "Export or delete anytime",
];

export default function Home() {
  return (
    <div className="min-h-screen overflow-x-clip">
      <LandingNav />
      <main className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-24 px-4 pt-12 pb-20 sm:px-8 sm:pt-16 md:gap-32">
        <section className="grid min-w-0 grid-cols-[minmax(0,1fr)] items-center gap-14 lg:grid-cols-[1fr_1.15fr] lg:gap-10">
          <div>
            <h1 className="font-serif text-[clamp(2.75rem,8vw,4.75rem)] leading-[1.02] tracking-tight text-balance">
              Magkano pa ang <em className="text-link">pwede today?</em>
            </h1>
            <p className="mt-6 max-w-md text-lg text-soft">
              Trackr takes what you have, sets aside your bills and savings, and
              splits the rest across the days until sahod. You get one honest
              number, every day.
            </p>
            <Cta className="mt-8" />
            <p className="mt-5 text-soft">Free. The demo needs no account.</p>
          </div>
          <div className="relative mx-auto w-full max-w-xl pb-10">
            <Shot
              kind="laptop"
              light={homeLaptopLight}
              dark={homeLaptopDark}
              alt="Trackr on a laptop: the amount left for today and the days until payday"
              sizes="(min-width: 1024px) 560px, 90vw"
              className="w-[92%]"
            />
            <div className="absolute right-0 bottom-0 w-[30%]">
              <Bubble
                className="absolute -top-12 right-2 rotate-3 max-sm:-top-10 max-sm:px-3 max-sm:text-xs whitespace-nowrap"
                tail="right-8"
              >
                Every peso, in its place
              </Bubble>
              <Shot
                kind="phone"
                light={homePhoneLight}
                dark={homePhoneDark}
                alt="The same screen on a phone"
                sizes="(min-width: 640px) 175px, 28vw"
              />
            </div>
          </div>
        </section>

        <FeatureShowcase />

        <section className="flex flex-col gap-8 lg:flex-row lg:gap-6">
          <div className={`${card} relative p-6 sm:p-10 lg:flex-[1.7]`}>
            <h2 className="font-serif text-4xl leading-tight tracking-tight text-balance sm:text-5xl">
              Trackr <em className="text-link">without e.</em>
            </h2>
            <p className="mt-3 max-w-md text-soft">
              We dropped the e. Everything you need is still here.
            </p>
            <ul className="mt-7 grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {INSIDE.map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <TbCheck size={20} aria-hidden className="shrink-0 text-link" />
                  {item}
                </li>
              ))}
            </ul>
            <Rings />
          </div>
          <div className="flex flex-col items-center justify-center rounded-3xl bg-brand p-8 text-center text-white shadow-key lg:flex-1">
            <p className="font-serif text-7xl tracking-tight">
              <span className="font-sans font-bold">₱</span>0
            </p>
            <p className="mt-2 mb-6 max-w-56">
              No subscriptions, no ads, and your data is never sold.
            </p>
            <Link href="/register" className={buttonClass("secondary", "min-h-13 px-7 text-base")}>
              Start tracking
            </Link>
          </div>
        </section>

        <Faq />

        <section className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <h2 className="font-serif text-4xl leading-tight tracking-tight text-balance sm:text-5xl">
            Your money, <em className="text-link">clearly yours.</em>
          </h2>
          <Cta className="shrink-0" />
        </section>
      </main>
      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-rule px-4 py-6 text-soft sm:px-8">
        <p>© 2026 Trackr</p>
        <Link href="/privacy" className={`rounded py-1 hover:text-ink ${focusRing}`}>
          Privacy
        </Link>
      </footer>
    </div>
  );
}

/** Holds the two cards together like a notebook, on a wide screen. */
function Rings() {
  return (
    <div
      aria-hidden
      className="absolute inset-y-0 right-0 z-10 hidden translate-x-[calc(50%+0.75rem)] flex-col justify-evenly py-8 lg:flex"
    >
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} viewBox="0 0 64 24" className="block h-6 w-16" fill="none">
          <circle cx="8" cy="15" r="6.5" className="fill-(--face-edge)" />
          <circle cx="56" cy="15" r="6.5" className="fill-(--blue-edge)" />
          <path
            d="M8 15 Q32 5 56 15"
            strokeWidth="9"
            strokeLinecap="round"
            className="stroke-slate-400"
          />
        </svg>
      ))}
    </div>
  );
}
