"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { FaUserCircle } from "react-icons/fa";
import { LuPanelLeftOpen } from "react-icons/lu";
import { TbLogout } from "react-icons/tb";
import QuickAdd from "@/components/home/QuickAdd";
import s from "@/components/home/money.module.css";
import KeepOffline from "@/components/layout/KeepOffline";
import LogoutDialog from "@/components/layout/LogoutDialog";
import SignalNote from "@/components/layout/SignalNote";
import TrackrMark from "@/components/TrackrMark";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { useAuth } from "@/context/AuthContext";
import { EntryProvider } from "@/context/EntryContext";
import { useAppHref, useStore } from "@/context/StoreContext";
import { useSidebarCollapsed } from "@/hooks/useSidebarCollapsed";
import { copy } from "@/lib/copy";
import { mainItems, moreItems, morePage, settingsPage, type NavItem } from "@/lib/navItems";

/** The frame of every page: brand, navigation, and quick add in thumb reach. */
export default function AppShell({ children }: { children: React.ReactNode }) {
  const { collapsed, toggle } = useSidebarCollapsed();
  const { user, displayName } = useAuth();
  const pathname = usePathname();
  const { demo } = useStore();
  const [confirmLogout, setConfirmLogout] = useState(false);

  return (
    <EntryProvider key={user.id}>
      <div className={s.look} data-collapsed={collapsed || undefined}>
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-60 focus:rounded-full focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:text-white"
        >
          {copy.nav.skip}
        </a>
        <aside className={s.sidebar}>
          <Brand />
          <Nav
            items={[...mainItems, ...moreItems]}
            className={s.sideNav}
          />
          <div className={s.sideFoot}>
            <button
              type="button"
              onClick={toggle}
              aria-expanded={!collapsed}
              aria-label={copy.nav.collapse}
            >
              <LuPanelLeftOpen
                size={18}
                aria-hidden
                className={collapsed ? "" : "rotate-180"}
              />
              <span className={s.text}>{copy.nav.collapse}</span>
            </button>
            {!demo && (
              <Link
                href={settingsPage.href}
                aria-label={settingsPage.label}
                title={settingsPage.label}
                aria-current={pathname === settingsPage.href ? "page" : undefined}
              >
                <settingsPage.icon size={18} aria-hidden />
                <span className={s.text}>{settingsPage.label}</span>
              </Link>
            )}
            {!demo && (
              <button
                type="button"
                data-out
                onClick={() => setConfirmLogout(true)}
                aria-label="Log out"
              >
                <TbLogout size={18} aria-hidden />
                <span className={s.text}>Log out</span>
              </button>
            )}
            <div className={`${s.who} flex items-center gap-3 px-3 pt-2`}>
              <FaUserCircle size={28} aria-hidden className="shrink-0 text-slate-400" />
              {!collapsed && (
                <>
                  <p className="min-w-0 flex-1 text-sm font-medium text-soft wrap-anywhere">
                    {displayName}
                  </p>
                  <ThemeToggle />
                </>
              )}
            </div>
          </div>
        </aside>
        <div className="min-w-0">
          <header className={s.top}>
            <div className="flex min-w-0 items-center gap-2.5">
              <TrackrMark className="h-5 w-auto shrink-0 text-blue-400" />
              <p className="min-w-0 font-serif text-lg wrap-anywhere">Hi, {displayName}!</p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <ThemeToggle />
              {!demo && (
                <Link
                  href={settingsPage.href}
                  aria-label={settingsPage.label}
                  aria-current={pathname === settingsPage.href ? "page" : undefined}
                  className={`rounded-full p-2.5 ${pathname === settingsPage.href ? "text-link" : "text-soft"}`}
                >
                  <settingsPage.icon size={20} aria-hidden />
                </Link>
              )}
            </div>
          </header>
          <main id="content" tabIndex={-1} className={`${s.main} outline-none`}>
            {children}
          </main>
        </div>
        <div className={s.bar}>
          <SignalNote />
          <QuickAdd />
          <Nav items={[...mainItems, morePage]} className={s.tabs} />
        </div>
        {confirmLogout && <LogoutDialog onClose={() => setConfirmLogout(false)} />}
        {!demo && <KeepOffline />}
      </div>
    </EntryProvider>
  );
}

function Brand() {
  return (
    <span className={s.brand}>
      <TrackrMark />
      <span className={s.text}>Trackr</span>
    </span>
  );
}

function Nav({ items, className }: { items: NavItem[]; className: string }) {
  const pathname = usePathname();
  const to = useAppHref();
  return (
    <nav aria-label="Trackr" className={className}>
      {items.map(({ label, href, icon: Icon }) => (
        <Link
          key={href}
          href={to(href)}
          aria-label={label}
          title={label}
          aria-current={
            pathname === to(href)
              ? "page"
              : href === morePage.href && moreItems.some((m) => pathname === to(m.href))
                ? true
                : undefined
          }
        >
          <Icon size={18} aria-hidden />
          <span className={s.text}>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
