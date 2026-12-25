import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  throw new Error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY. See .env.local.example.",
  );
}

/**
 * True when this page was opened from a password reset email. Read before the
 * client starts, because the client clears the link's details from the URL.
 */
export const openedFromResetLink =
  typeof window !== "undefined" &&
  window.location.hash.includes("type=recovery");

export const supabase = createClient(url, anonKey);

/** Server only: a client that acts as the signed-in user, so RLS applies. */
export function createUserClient(accessToken: string): SupabaseClient {
  return createClient(url!, anonKey!, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
