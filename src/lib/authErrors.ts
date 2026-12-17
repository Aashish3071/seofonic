/**
 * Which message the sign-in page shows for a failed Supabase sign-up or
 * password sign-in. Supabase's own words aren't shown to people: they name
 * settings, not what to do next.
 */
type AuthError = { code?: string | null; message?: string | null; status?: number | null };

/** Sign-up: key into the sign-in page's error messages. */
export function signUpErrorKey(error: AuthError): string {
  const code = error.code ?? "";
  const message = (error.message ?? "").toLowerCase();
  // Supabase couldn't send the confirmation email: its built-in mail only
  // reaches the project's own team and a few messages an hour.
  if (
    code === "email_address_not_authorized" ||
    code === "over_email_send_rate_limit" ||
    message.includes("not authorized") ||
    message.includes("sending confirmation email") ||
    message.includes("rate limit")
  )
    return "send";
  if (code === "user_already_exists" || message.includes("already registered"))
    return "exists";
  return "register";
}

/** Password sign-in: key into the sign-in page's error messages. */
export function signInErrorKey(error: AuthError): string {
  const code = error.code ?? "";
  const message = (error.message ?? "").toLowerCase();
  if (code === "email_not_confirmed" || message.includes("not confirmed"))
    return "unconfirmed";
  return "login";
}
