import type { StaticImageData } from "next/image";
import addDark from "../../../public/screens/add-phone-dark.webp";
import addLight from "../../../public/screens/add-phone-light.webp";
import billsDark from "../../../public/screens/bills-phone-dark.webp";
import billsLight from "../../../public/screens/bills-phone-light.webp";
import insightsDark from "../../../public/screens/insights-phone-dark.webp";
import insightsLight from "../../../public/screens/insights-phone-light.webp";
import peligroDark from "../../../public/screens/peligro-phone-dark.webp";
import peligroLight from "../../../public/screens/peligro-phone-light.webp";
import singilDark from "../../../public/screens/singil-phone-dark.webp";
import singilLight from "../../../public/screens/singil-phone-light.webp";
import Bubble from "@/components/landing/Bubble";
import Shot from "@/components/landing/Shot";
import { card } from "@/lib/styles";

interface Feature {
  title: string;
  body: string;
  pill: string;
  alt: string;
  light: StaticImageData;
  dark: StaticImageData;
  /** Which end of the phone sticks into the picture. */
  show: "top" | "bottom";
}

const features: Feature[] = [
  {
    title: "Type it like a text.",
    pill: "140 milktea gcash",
    body: "Price, name, wallet, done. Trackr reads the line and files it for you, with no AI involved.",
    alt: "Typing 140 milktea gcash at the bottom of the screen",
    light: addLight,
    dark: addDark,
    show: "bottom",
  },
  {
    title: "Know your petsa de peligro.",
    pill: "Bago pa maubos",
    body: "It looks at your usual days and tells you when the money runs out, while you can still do something about it.",
    alt: "The home screen warning that money runs out before payday",
    light: peligroLight,
    dark: peligroDark,
    show: "top",
  },
  {
    title: "Bills first, milktea later.",
    pill: "Bayad na",
    body: "Money for bills due before sahod is set aside, so it never looks like it is yours to spend.",
    alt: "The list of bills due before payday",
    light: billsLight,
    dark: billsDark,
    show: "top",
  },
  {
    title: "Singilin, minus the awkward.",
    pill: "Uy, birthday mo pala",
    body: "Keep track of utang, both ways. Trackr writes the reminder in three moods. You decide if it gets sent.",
    alt: "A friendly reminder message to a friend who owes money",
    light: singilLight,
    dark: singilDark,
    show: "top",
  },
  {
    title: "Saan napunta?",
    pill: "Food na naman",
    body: "See what each category cost you, next to the same days last month.",
    alt: "Spending per category compared to last month",
    light: insightsLight,
    dark: insightsDark,
    show: "top",
  },
];

export default function FeatureShowcase() {
  return (
    <section id="features" className="scroll-mt-24">
      <h2 className="mb-10 font-serif text-4xl leading-tight tracking-tight text-balance sm:text-5xl">
        Made for the days <em className="text-link">before sahod.</em>
      </h2>
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-6">
        {features.map((f, i) => (
          <li
            key={f.title}
            className={`${card} flex flex-col overflow-hidden ${i < 2 ? "md:col-span-3" : "md:col-span-2"}`}
          >
            <div className="p-6 pb-0">
              <h3 className="font-serif text-2xl leading-snug">{f.title}</h3>
              <p className="mt-2 text-soft">{f.body}</p>
            </div>
            <div className="relative mt-auto h-80 pt-10">
              <Bubble
                className={`absolute top-6 ${i % 2 ? "right-5 rotate-3" : "left-5 -rotate-3"}`}
                tail={i % 2 ? "left-8" : "right-8"}
              >
                {f.pill}
              </Bubble>
              <div className="relative h-full overflow-hidden">
                <Shot
                  kind="phone"
                  light={f.light}
                  dark={f.dark}
                  alt={f.alt}
                  sizes="280px"
                  className={`absolute left-1/2 w-[min(15.5rem,90%)] -translate-x-1/2 sm:w-[min(17.5rem,90%)] ${
                    f.show === "top" ? "top-4" : "bottom-6"
                  }`}
                />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
