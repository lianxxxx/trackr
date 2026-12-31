import { words } from "@/lib/copy";
import type { Copy } from "@/lib/copy/en";

/** What browsers call a request that never got an answer. */
export const NO_SIGNAL = "Failed to fetch";

// Supabase error codes we can explain in plain words.
const KNOWN: Record<string, keyof Copy["errors"]> = {
  invalid_credentials: "wrongLogin",
  email_not_confirmed: "confirmFirst",
  user_already_exists: "emailTaken",
  email_exists: "emailTaken",
  weak_password: "weakPassword",
  same_password: "samePassword",
  over_request_rate_limit: "tooManyTries",
  over_email_send_rate_limit: "tooManyEmails",
  email_address_invalid: "badEmail",
  signup_disabled: "closed",
  session_not_found: "session",
  session_expired: "session",
  PGRST301: "session",
  PGRST303: "session",
  "42501": "notAllowed",
  "23514": "badValue",
  "23503": "accountGone",
};

/** Turns any error into a message that is safe and useful to show. */
export function friendlyError(error: unknown): string {
  const t = words().errors;
  if (typeof error !== "object" || error === null) return t.generic;
  const { code, message } = error as { code?: unknown; message?: unknown };
  if (typeof code === "string" && KNOWN[code]) return t[KNOWN[code]];
  if (
    typeof message === "string" &&
    /failed to fetch|networkerror|load failed|fetch failed|timed out|aborted/i.test(message)
  ) {
    return t.noSignal;
  }
  return t.generic;
}
