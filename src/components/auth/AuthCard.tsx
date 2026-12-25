import Link from "next/link";
import TrackrMark from "@/components/TrackrMark";
import { card, focusRing, muted } from "@/lib/styles";

export default function AuthCard({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description?: string;
  children?: React.ReactNode;
  footer?: { text?: string; link: string; href: string };
}) {
  return (
    <main className="min-h-dvh flex items-center justify-center px-5 py-10 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-50">
      <div className={`w-full max-w-sm px-6 sm:px-8 py-10 ${card}`}>
        <div className="mb-8 text-center">
          <Link
            href="/"
            aria-label="Trackr home"
            className={`inline-block rounded-lg ${focusRing}`}
          >
            <TrackrMark className="h-10 w-auto text-blue-400" />
          </Link>
          <h1 className="font-serif text-3xl tracking-tight mt-4">{title}</h1>
          {description && (
            <p className={`text-sm mt-2 ${muted}`}>{description}</p>
          )}
        </div>
        {children}
        {footer && (
          <p className={`text-sm text-center mt-6 ${muted}`}>
            {footer.text}{" "}
            <Link
              href={footer.href}
              className={`font-medium text-blue-500 hover:text-blue-600 rounded ${focusRing}`}
            >
              {footer.link}
            </Link>
          </p>
        )}
      </div>
    </main>
  );
}
