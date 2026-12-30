"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LuPanelLeftOpen, LuSettings } from "react-icons/lu";
import { TbLogout } from "react-icons/tb";
import QuickAdd from "@/components/home/QuickAdd";
import s from "@/components/home/money.module.css";
import TrackrMark from "@/components/TrackrMark";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { useAuth } from "@/context/AuthContext";
import { EntryProvider } from "@/context/EntryContext";
import { useAppHref, useStore } from "@/context/StoreContext";
import { useSidebarCollapsed } from "@/hooks/useSidebarCollapsed";
import { copy } from "@/lib/copy";
import { navItems, type NavItem } from "@/lib/navItems";
import { focusRing } from "@/lib/styles";

const SETTINGS: NavItem = {
  label: copy.nav.settings,
  href: "/settings",
  icon: LuSettings,
};

/** Insights needs a login, because the AI has a daily limit. */
const demoItems = navItems.filter((item) => item.href !== "/insights");

/** The frame of every page: brand, navigation, and quick add in thumb reach. */
export default function AppShell({ children }: { children: React.ReactNode }) {
  const { collapsed, toggle } = useSidebarCollapsed();
  const { user, logout } = useAuth();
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
            items={demo ? demoItems : [...navItems, SETTINGS]}
            className={s.sideNav}
          />
          <div className={s.sideFoot}>
            {!collapsed && (
              <div className="mb-2 px-3">
                <ThemeToggle />
              </div>
            )}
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
              <button
                type="button"
                onClick={() => setConfirmLogout(true)}
                aria-label="Log out"
              >
                <TbLogout size={18} aria-hidden />
                <span className={s.text}>Log out</span>
              </button>
            )}
          </div>
        </aside>
        <div className="min-w-0">
          <header className={s.top}>
            <Brand />
            <div className={s.topActions}>
              <ThemeToggle />
              {!demo && (
                <Link
                  href={SETTINGS.href}
                  aria-label={SETTINGS.label}
                  className={`rounded-full p-3 text-soft ${focusRing}`}
                >
                  <LuSettings size={20} aria-hidden />
                </Link>
              )}
            </div>
          </header>
          <main id="content" tabIndex={-1} className={`${s.main} outline-none`}>
            {children}
          </main>
        </div>
        <div className={s.bar}>
          <QuickAdd />
          <Nav items={demo ? demoItems : navItems} className={s.tabs} />
        </div>
        {confirmLogout && (
          <ConfirmDialog
            title="Log out?"
            description="You'll go back to the login page."
            confirmLabel="Log out"
            icon={<TbLogout size={18} />}
            onClose={() => setConfirmLogout(false)}
            onConfirm={logout}
          />
        )}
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
          aria-current={pathname === to(href) ? "page" : undefined}
        >
          <Icon size={18} aria-hidden />
          <span className={s.text}>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
