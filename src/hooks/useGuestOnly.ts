"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { storedUser, supabase } from "@/lib/supabase";

/** Sends people who are already signed in, or just signed in, to the app. */
export function useGuestOnly() {
  const router = useRouter();
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange(() => {
      if (storedUser()) router.replace("/dashboard");
    });
    return () => data.subscription.unsubscribe();
  }, [router]);
}
