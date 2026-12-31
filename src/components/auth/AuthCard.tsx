import Link from "next/link";
import TrackrMark from "@/components/TrackrMark";
import LanguageSwitch from "@/components/ui/LanguageSwitch";
import { useCopy, useLanguage } from "@/hooks/useCopy";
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
  const copy = useCopy();
  return (
    <main lang={useLanguage()} className="min-h-dvh flex items-center justify-center px-5 py-10 text-ink">
      <div className={`w-full max-w-sm px-6 sm:px-8 py-10 ${card}`}>
        <div className="mb-8 text-center">
          <Link
            href="/"
            aria-label={copy.auth.home}
            className={`inline-block rounded-lg ${focusRing}`}
          >
            <TrackrMark className="h-10 w-auto text-blue-400" />
          </Link>
          <h1 className="font-serif text-3xl tracking-tight mt-4 wrap-anywhere">{title}</h1>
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
              className={`font-medium text-link hover:underline rounded ${focusRing}`}
            >
              {footer.link}
            </Link>
          </p>
        )}
        <div className="mt-6 flex justify-center">
          <LanguageSwitch />
        </div>
      </div>
    </main>
  );
}
