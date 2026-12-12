import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { url, key } from "./supabase-config";
export function configured() {
  return !!(url && key);
}
export const cookieOptions = {
  httpOnly: true,
  secure: process.env.VERCEL === "1",
  sameSite: "lax" as const,
  path: "/",
};
export async function account() {
  const jar = await cookies();
  return createServerClient(url, key, {
    cookieOptions,
    cookies: {
      getAll: () => jar.getAll(),
      setAll(changes) {
        for (const { name, value, options } of changes)
          jar.set(name, value, { ...options, ...cookieOptions });
      },
    },
  });
}
