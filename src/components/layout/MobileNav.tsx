import Link from "next/link";
import { usePathname } from "next/navigation";
import { LuSettings } from "react-icons/lu";
import TrackrMark from "@/components/TrackrMark";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { navItems } from "@/lib/navItems";
import { focusRing, muted } from "@/lib/styles";

export default function MobileNav({ name }: { name: string }) {
  const pathname = usePathname();

  return (
    <>
      <header className="md:hidden fixed top-0 inset-x-0 z-40 bg-white/85 dark:bg-slate-950/85 backdrop-blur-xl flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-200/80 dark:border-slate-800">
        <div className="flex min-w-0 items-center gap-2.5">
          <TrackrMark className="h-5 w-auto shrink-0 text-blue-400" />
          <p className="font-serif text-lg truncate">Hi, {name}!</p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <ThemeToggle />
          <Link
            href="/settings"
            aria-label="Settings"
            aria-current={pathname === "/settings" ? "page" : undefined}
            className={`p-2.5 rounded-full transition-colors ${focusRing} ${
              pathname === "/settings" ? "text-blue-500" : muted
            }`}
          >
            <LuSettings size={20} aria-hidden />
          </Link>
        </div>
      </header>

      <nav
        aria-label="Main"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-t border-slate-200/80 dark:border-slate-800 grid grid-cols-5 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        {navItems.map(({ label, href, icon: Icon }) => {
          const isActive = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={`flex flex-col items-center gap-1 py-2 text-[11px] font-medium transition-colors ${
                isActive ? "text-blue-500 dark:text-blue-400" : muted
              }`}
            >
              <Icon size={20} aria-hidden />
              <span className="whitespace-nowrap">{label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
