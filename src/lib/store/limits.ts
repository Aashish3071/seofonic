import { adminClient } from "./admin";
import { NextResponse } from "next/server";

// Reservations are attempts, including failed jobs. A run can make multiple calls.
const caps = {
  crawl: [8, 200], analysis: [20, 400], keywords: [40, 800],
  assistant: [30, 600], content: [12, 200], visibility: [4, 60],
  audit: [30, 1000], onboarding: [12, 300],
} as const;
type Operation = keyof typeof caps;
function limit(key: string, fallback: number) {
  const raw = process.env[key]?.trim();
  if (!raw) return fallback;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value > 0 && value <= 2147483647 ? value : 0;
}

export async function reserve(scope: string, operation: Operation) {
  const key = "SEO_LIMIT_" + operation.toUpperCase();
  const [local, global] = caps[operation];
  try {
    const db = adminClient();
    if (!db) throw Error();
    const { data, error } = await db.rpc("seofonic_reserve", {
      p_scope: scope, p_operation: operation, p_limit: limit(key, local),
      p_global: limit(key + "_GLOBAL", global),
    });
    if (error || typeof data !== "boolean") throw Error();
    if (data) return null;
    const seconds = 86400 - Math.floor(Date.now()/1000) % 86400;
    console.warn("seo.limit", { operation });
    return NextResponse.json({error:"Daily limit reached. Try again after midnight UTC."},
      {status:429, headers:{"Retry-After":String(seconds)}});
  } catch {
    console.error("seo.limit_unavailable", { operation });
    return NextResponse.json({error:"Usage checks are temporarily unavailable. Please retry in a few minutes."},
      {status:503,headers:{"Retry-After":"60"}});
  }
}
