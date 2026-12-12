export const trialCookie = "seofonic_trial";
export const day = 86400000;
export const duration = 7 * day;
export function trialState(value: string | undefined, now = Date.now()) {
  if (value === undefined) return { status: "new" as const };
  const end = Number(value) + duration;
  if (!Number.isSafeInteger(end) || end <= now || end > now + duration)
    return { status: "expired" as const };
  return { status: "active" as const, end };
}
