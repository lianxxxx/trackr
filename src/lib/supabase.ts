import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { NO_SIGNAL } from "@/lib/errors";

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

/** The same name the client picks by itself, so nobody is logged out by this. */
export const LOGIN_KEY = `sb-${new URL(url).hostname.split(".")[0]}-auth-token`;

/** On a weak signal a request can hang for minutes. Give up and say so. */
const REQUEST_MS = 20_000;

interface Login {
  access_token: string;
  user: User;
}

const readLogin = (text: string | null): Login | null => {
  try {
    return JSON.parse(text ?? "null");
  } catch {
    return null;
  }
};

/** The login that was ended here. A renewal still on its way must not undo that. */
let ended: Login | null = null;
const wasEnded = (text: string) => {
  const user = readLogin(text)?.user;
  return !!user && user.id === ended?.user.id && user.last_sign_in_at === ended.user.last_sign_in_at;
};

const storage = {
  getItem: (key: string) => localStorage.getItem(key),
  setItem: (key: string, text: string) => {
    if (!wasEnded(text)) localStorage.setItem(key, text);
  },
  removeItem: (key: string) => localStorage.removeItem(key),
};

export const supabase = createClient(url, anonKey, {
  auth: { storageKey: LOGIN_KEY, ...(typeof window !== "undefined" && { storage }) },
  global: {
    fetch: async (input, init) => {
      // Without a login the client asks as a stranger, and the database answers
      // "nothing here". That would look like all the money is gone.
      const asStranger = new Headers(init?.headers).get("Authorization") === `Bearer ${anonKey}`;
      if (asStranger && String(input).includes("/rest/v1/")) throw new TypeError(NO_SIGNAL);
      return fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(REQUEST_MS) });
    },
  },
});

/**
 * Who logged in on this device, also when an old login can't be renewed because
 * there is no signal. Null after logging out.
 */
export function storedUser(): User | null {
  return readLogin(localStorage.getItem(LOGIN_KEY))?.user ?? null;
}

/**
 * Logs out this device right away. The server is told after that, because it can
 * take long or fail, and signing out through the client could then end the login
 * of whoever signs in next.
 */
export function endLogin(login = localStorage.getItem(LOGIN_KEY)) {
  ended = readLogin(login);
  localStorage.removeItem(LOGIN_KEY);
  if (ended) void supabase.auth.admin.signOut(ended.access_token, "local").catch(() => {});
}

/** Server only: a client that acts as the signed-in user, so RLS applies. */
export function createUserClient(accessToken: string): SupabaseClient {
  return createClient(url!, anonKey!, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
