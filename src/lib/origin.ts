export function origin() {
  const origin =
    process.env.SITE_URL ||
    (process.env.VERCEL_ENV === "production"
      ? "https://www.seofonic.com"
      : process.env.VERCEL_URL
        ? "https://" + process.env.VERCEL_URL
        : "http://localhost:3000");
  return new URL(origin).origin;
}
