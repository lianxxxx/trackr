"use client";

import type { User } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import TrackrLoader from "@/components/ui/TrackrLoader";
import { AuthContext, type AuthValue } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { useMounted } from "@/hooks/useMounted";
import { clearKept, clearOutbox } from "@/lib/device";
import { forgetLogin, LOGIN_KEY, storedUser, supabase } from "@/lib/supabase";

/** How long logging out may wait for the server. */
const LOGOUT_MS = 5000;

/** Shows its children only to a signed-in user. Everyone else goes to login. */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  // undefined means "still checking"
  const [checked, setUser] = useState<User | null | undefined>(undefined);
  // Open right away for someone who logged in here before. Without signal the
  // check can take half a minute.
  const mounted = useMounted();
  const known = useMemo(() => (mounted ? (storedUser() ?? undefined) : undefined), [mounted]);
  const user = checked === undefined ? known : checked;
  const router = useRouter();
  const { showToast } = useToast();

  // Fires once on load, then on every login, logout, expiry and profile change,
  // including changes made in another tab.
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") void clearKept().catch(() => {});
      // Without signal an old login can't be renewed, but it is still theirs.
      setUser(session?.user ?? storedUser());
    });
    // Without signal, a logout in another tab is only seen here.
    const otherTab = (event: StorageEvent) => {
      if ((event.key === LOGIN_KEY || event.key === null) && !storedUser()) setUser(null);
    };
    window.addEventListener("storage", otherTab);
    return () => {
      data.subscription.unsubscribe();
      window.removeEventListener("storage", otherTab);
    };
  }, []);

  useEffect(() => {
    if (user === null) router.replace("/login");
  }, [user, router]);

  const logout = useCallback(async () => {
    const id = user?.id;
    // Telling the server can take a minute on a weak signal, or with an old login.
    // This device must forget right away.
    await Promise.race([
      supabase.auth.signOut({ scope: "local" }).catch(() => {}),
      new Promise((resolve) => setTimeout(resolve, navigator.onLine ? LOGOUT_MS : 0)),
    ]);
    forgetLogin();
    await Promise.all([clearKept(), id && clearOutbox(id)]).catch(() => {});
    setUser(null);
    showToast("success", "You've been logged out.");
  }, [showToast, user?.id]);

  const value = useMemo<AuthValue | null>(
    () =>
      user
        ? {
            user,
            displayName: user.user_metadata?.name || user.email || "there",
            logout,
          }
        : null,
    [user, logout],
  );

  if (!value) return <TrackrLoader />;
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
