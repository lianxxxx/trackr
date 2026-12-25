"use client";

import { useState } from "react";
import { TbLogout } from "react-icons/tb";
import DesktopSidebar from "@/components/layout/DesktopSidebar";
import MobileNav from "@/components/layout/MobileNav";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { useAuth } from "@/context/AuthContext";
import { useSidebarCollapsed } from "@/hooks/useSidebarCollapsed";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { collapsed, toggle } = useSidebarCollapsed();
  const { displayName, logout } = useAuth();
  const [confirmLogout, setConfirmLogout] = useState(false);

  return (
    <div
      // Lets the sidebar, content and floating bars share one width.
      style={
        { "--sidebar-w": collapsed ? "5rem" : "16rem" } as React.CSSProperties
      }
      className="min-h-dvh bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50"
    >
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-60 focus:rounded-full focus:bg-blue-500 focus:px-4 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to content
      </a>
      <DesktopSidebar
        name={displayName}
        collapsed={collapsed}
        onToggle={toggle}
        onLogout={() => setConfirmLogout(true)}
      />
      <MobileNav name={displayName} />
      <main
        id="content"
        className="px-4 pt-22 pb-32 md:px-8 md:pt-10 md:pb-24 md:ml-(--sidebar-w) transition-[margin] duration-300"
      >
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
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
  );
}
