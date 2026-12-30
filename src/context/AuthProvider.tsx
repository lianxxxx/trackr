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
import { forgetLogin, storedUser, supabase } from "@/lib/supabase";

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
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (user === null) router.replace("/login");
  }, [user, router]);

  const logout = useCallback(async () => {
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) {
      // The server could not be told. This device must still forget.
      forgetLogin();
      setUser(null);
    }
    await Promise.all([clearKept(), clearOutbox()]).catch(() => {});
    showToast("success", "You've been logged out.");
  }, [showToast]);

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
