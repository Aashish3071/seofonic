import Link from "next/link";
import { routes } from "./routes";

export function Logo({ className = "logo" }: { className?: string }) {
  return (
    <Link className={className} href={routes.home} aria-label="Seofonic home">
      <svg
        className="logo__mark"
        viewBox="0 0 32 32"
        width="28"
        height="28"
        aria-hidden="true"
        focusable="false"
      >
        <rect width="32" height="32" rx="8" fill="currentColor" />
        <path
          d="M9 21.5v-4M14 21.5v-8M19 21.5v-11"
          stroke="#e6f5c8"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <circle cx="23.5" cy="10.5" r="2" fill="#ff6f59" />
      </svg>
      <span className="logo__word">Seofonic</span>
    </Link>
  );
}
