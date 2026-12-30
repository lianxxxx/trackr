"use client";

import type { User } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import TrackrLoader from "@/components/ui/TrackrLoader";
import { useToast } from "@/context/ToastContext";
import { friendlyError } from "@/lib/errors";
import { supabase } from "@/lib/supabase";

interface AuthValue {
  user: User;
  displayName: string;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthValue | null>(null);

/** Shows its children only to a signed-in user. Everyone else goes to login. */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  // undefined means "still checking"
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const router = useRouter();
  const { showToast } = useToast();

  // Fires once on load, then on every login, logout, expiry and profile change,
  // including changes made in another tab.
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) =>
      setUser(session?.user ?? null),
    );
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (user === null) router.replace("/login");
  }, [user, router]);

  const logout = useCallback(async () => {
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) showToast("error", friendlyError(error));
    else showToast("success", "You've been logged out.");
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

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider");
  return value;
}
