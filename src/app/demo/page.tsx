import Link from "next/link";
import { copy } from "@/lib/copy";
import { LOOKS } from "@/lib/looks";

export default function DemoPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-5 py-12">
      <h1 className="font-serif text-4xl">Tatlong itsura ng Trackr</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-300">{copy.demo.note}</p>
      <ul className="mt-8 divide-y divide-slate-300 border-y border-slate-300 dark:divide-slate-700 dark:border-slate-700">
        {LOOKS.map((l) => (
          <li key={l.name}>
            <Link
              href={`/demo/${l.name}`}
              className="block py-5 outline-offset-4 hover:underline focus-visible:outline-2"
            >
              <span className="block text-2xl font-semibold">{l.title}</span>
              <span className="mt-1 block text-slate-600 dark:text-slate-300">{l.line}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
