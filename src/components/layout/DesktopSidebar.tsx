import Link from "next/link";
import { usePathname } from "next/navigation";
import { FaUserCircle } from "react-icons/fa";
import { LuPanelLeftOpen, LuSettings } from "react-icons/lu";
import { TbLogout } from "react-icons/tb";
import TrackrMark from "@/components/TrackrMark";
import { navItems } from "@/lib/navItems";
import { focusRing, muted } from "@/lib/styles";

interface Props {
  name: string;
  collapsed: boolean;
  onToggle: () => void;
  onLogout: () => void;
}

export default function DesktopSidebar({
  name,
  collapsed,
  onToggle,
  onLogout,
}: Props) {
  const pathname = usePathname();

  const item = `flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-colors w-full cursor-pointer ${focusRing} ${collapsed ? "justify-center" : ""}`;
  const idle =
    "text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-200";
  const active =
    "bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400";

  // When collapsed only the icon shows, so the label moves to aria-label.
  const labelled = (label: string) =>
    collapsed ? { title: label, "aria-label": label } : {};
  const link = (href: string) => ({
    href,
    className: `${item} ${pathname === href ? active : idle}`,
    "aria-current": pathname === href ? ("page" as const) : undefined,
  });

  return (
    <aside className="hidden md:flex flex-col h-dvh w-(--sidebar-w) overflow-y-auto bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800 fixed left-0 top-0 z-40 transition-[width] duration-300">
      <Link
        href="/dashboard"
        aria-label="Trackr dashboard"
        className={`flex items-center gap-2.5 px-6 pt-7 pb-5 ${collapsed ? "justify-center" : ""} ${focusRing}`}
      >
        <TrackrMark className="h-6 w-auto shrink-0 text-blue-400" />
        {!collapsed && (
          <span className="font-serif text-2xl tracking-tight">Trackr</span>
        )}
      </Link>

      <nav aria-label="Main" className="flex-1 px-3 py-3 flex flex-col gap-1">
        {navItems.map(({ label, href, icon: Icon }) => (
          <Link key={href} {...link(href)} {...labelled(label)}>
            <Icon size={18} className="shrink-0" aria-hidden />
            {!collapsed && label}
          </Link>
        ))}
      </nav>

      <div className="px-3 py-3 border-t border-slate-200/80 dark:border-slate-800 flex flex-col gap-1">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={!collapsed}
          {...labelled("Expand sidebar")}
          className={`${item} ${idle}`}
        >
          <LuPanelLeftOpen
            size={18}
            aria-hidden
            className={`shrink-0 transition-transform duration-300 ${collapsed ? "" : "rotate-180"}`}
          />
          {!collapsed && "Collapse"}
        </button>
        <Link {...link("/settings")} {...labelled("Settings")}>
          <LuSettings size={18} className="shrink-0" aria-hidden />
          {!collapsed && "Settings"}
        </Link>
        <button
          type="button"
          onClick={onLogout}
          {...labelled("Log out")}
          className={`${item} text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10`}
        >
          <TbLogout size={18} className="shrink-0" aria-hidden />
          {!collapsed && "Log out"}
        </button>
        <div
          title={name}
          className={`flex items-center gap-3 px-3 pt-3 ${collapsed ? "justify-center" : ""}`}
        >
          <FaUserCircle
            size={28}
            aria-hidden
            className="text-slate-400 shrink-0"
          />
          {!collapsed && (
            <p className={`text-sm font-medium truncate ${muted}`}>{name}</p>
          )}
        </div>
      </div>
    </aside>
  );
}
