import React from "react";

export function BrandLogo({
  size = "md",
  theme = "light",
}: {
  size?: "sm" | "md";
  theme?: "light" | "dark";
}) {
  const iconSize = size === "sm" ? "h-7 w-7" : "h-8 w-8";
  const textSize = size === "sm" ? "text-[16px]" : "text-[19px]";
  const textColor = theme === "dark" ? "text-white" : "text-slate-950";

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={iconSize}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="seofonicBorder" x1="8" y1="56" x2="56" y2="8" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6D28D9" />
            <stop offset="55%" stopColor="#A855F7" />
            <stop offset="100%" stopColor="#F9A8D4" />
          </linearGradient>
          <linearGradient id="seofonicFill" x1="16" y1="46" x2="48" y2="18" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7C3AED" />
            <stop offset="50%" stopColor="#C084FC" />
            <stop offset="100%" stopColor="#FBB6CE" />
          </linearGradient>
        </defs>

        {/* Rounded squircle container */}
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="16"
          fill="#070422"
          stroke="url(#seofonicBorder)"
          strokeWidth="2.5"
        />

        {/* Top slanted bar */}
        <path
          d="M25.5 23.2C26.1 21.7 27.3 20.6 28.9 20L43.2 14.8C45.8 13.9 48.2 16.3 47.4 18.9L45.9 23.5C45.3 25.1 44.1 26.2 42.5 26.8L25.2 33.1C22.6 34 20.2 31.6 21 29L25.5 23.2Z"
          fill="url(#seofonicFill)"
        />

        {/* Bottom-left slanted bar */}
        <path
          d="M19.8 39.2C20.4 37.7 21.6 36.6 23.2 36L29.1 33.8C31.5 32.9 33.8 35.1 33.1 37.6L31.4 42.9C30.8 44.5 29.6 45.6 28 46.2L20.1 49.1C17.5 50 15.1 47.6 15.9 45L19.8 39.2Z"
          fill="url(#seofonicFill)"
        />

        {/* Bottom-right slanted bar */}
        <path
          d="M34.2 34C34.8 32.5 36 31.4 37.6 30.8L41.8 29.2C44.3 28.3 46.7 30.6 45.9 33.1L44.2 38.4C43.6 40 42.4 41.1 40.8 41.7L34.5 44C32 44.9 29.6 42.6 30.4 40.1L34.2 34Z"
          fill="url(#seofonicFill)"
        />
      </svg>
      <span className={`font-bold tracking-tight ${textColor} ${textSize}`}>
        Seofonic
      </span>
    </div>
  );
}
