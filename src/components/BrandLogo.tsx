import React from "react";

export function BrandLogo({
  size = "md",
}: {
  size?: "sm" | "md";
}) {
  const iconSize = size === "sm" ? "h-5 w-5" : "h-6 w-6";
  const textSize = size === "sm" ? "text-[15px]" : "text-[17px]";

  return (
    <div className="inline-flex items-center gap-2 select-none">
      <svg
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={iconSize}
        aria-hidden="true"
      >
        <rect width="28" height="28" rx="6" fill="#111110" />
        <path d="M7 18.5H21V21H7V18.5Z" fill="#14532D" />
        <path d="M7 12.75H17.5V15.25H7V12.75Z" fill="#A7F3D0" />
        <path d="M7 7H14V9.5H7V7Z" fill="#FFFFFF" />
      </svg>
      <span className={`font-semibold tracking-[-0.02em] text-[#111110] ${textSize}`}>
        StrataRank
      </span>
    </div>
  );
}
