"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { supabase } from "@/lib/supabase";

/** Sends people who are already signed in, or just signed in, to the app. */
export function useGuestOnly() {
  const router = useRouter();
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) router.replace("/dashboard");
    });
    return () => data.subscription.unsubscribe();
  }, [router]);
}
