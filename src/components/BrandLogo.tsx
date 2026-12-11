import React from "react";

export function BrandLogo({
  size = "md",
}: {
  size?: "sm" | "md";
}) {
  const iconSize = size === "sm" ? "h-6 w-6" : "h-7 w-7";
  const textSize = size === "sm" ? "text-base" : "text-lg";

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={iconSize}
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="8" fill="#09090B" />
        <path
          d="M8 21.5L16 17.5L24 21.5L16 25.5L8 21.5Z"
          fill="#1D4ED8"
        />
        <path
          d="M8 16L16 12L24 16L16 20L8 16Z"
          fill="#60A5FA"
        />
        <path
          d="M8 10.5L16 6.5L24 10.5L16 14.5L8 10.5Z"
          fill="#FFFFFF"
        />
      </svg>
      <span className={`font-semibold tracking-tight text-[#09090B] ${textSize}`}>
        StrataRank
      </span>
    </div>
  );
}
