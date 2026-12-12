// Publishable project identifier only. No elevated credentials.
// Override both settings together for staging and local Supabase.
export const url =
  process.env.SUPABASE_URL ?? "https://imgnwowkctjfspwujhza.supabase.co";
export const key =
  process.env.SUPABASE_PUBLISHABLE_KEY ??
  "sb_publishable_yH6irLJtZuvOyISA4bnEyw_cVL-n-wy";
