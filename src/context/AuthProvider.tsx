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
import { words } from "@/lib/copy";
import { clearKept, clearOutbox } from "@/lib/device";
import { endLogin, LOGIN_KEY, storedUser, supabase } from "@/lib/supabase";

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
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") void clearKept().catch(() => {});
      // Without signal an old login can't be renewed, but it is still theirs.
      setUser(storedUser());
    });
    // Without signal, a logout in another tab is only seen here.
    const otherTab = (event: StorageEvent) => {
      if ((event.key !== LOGIN_KEY && event.key !== null) || storedUser()) return;
      if (event.oldValue) endLogin(event.oldValue);
      setUser(null);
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
    endLogin();
    await Promise.all([clearKept(), id && clearOutbox(id)]).catch(() => {});
    setUser(null);
    showToast("success", words().logout.done);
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
