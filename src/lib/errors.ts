const GENERIC = "Something went wrong. Please try again.";

/** What browsers call a request that never got an answer. */
export const NO_SIGNAL = "Failed to fetch";

// Supabase error codes we can explain in plain words.
const MESSAGES: Record<string, string> = {
  invalid_credentials: "Wrong email or password.",
  email_not_confirmed: "Confirm your email first. Check your inbox.",
  user_already_exists: "That email already has an account. Try logging in.",
  email_exists: "That email already has an account. Try logging in.",
  weak_password: "That password is too easy to guess. Try a longer one.",
  same_password: "Use a password that's different from your current one.",
  over_request_rate_limit: "Too many tries. Wait a few minutes, then try again.",
  over_email_send_rate_limit:
    "Too many emails sent. Wait a few minutes, then try again.",
  email_address_invalid: "That email address doesn't look right.",
  signup_disabled: "Sign ups are closed right now.",
  session_not_found: "Your session ended. Please log in again.",
  session_expired: "Your session ended. Please log in again.",
  PGRST301: "Your session ended. Please log in again.",
  PGRST303: "Your session ended. Please log in again.",
  "42501": "You don't have access to do that.",
  "23514": "One of the values isn't allowed. Check the form and try again.",
  "23503": "That account no longer exists. Pick another one.",
};

/** Turns any error into a message that is safe and useful to show. */
export function friendlyError(error: unknown): string {
  if (typeof error !== "object" || error === null) return GENERIC;
  const { code, message } = error as { code?: unknown; message?: unknown };
  if (typeof code === "string" && MESSAGES[code]) return MESSAGES[code];
  if (
    typeof message === "string" &&
    /failed to fetch|networkerror|load failed|fetch failed|timed out|aborted/i.test(message)
  ) {
    return "Can't reach Trackr. Check your internet and try again.";
  }
  return GENERIC;
}
