import React from "react";

export function BrandLogo({
  size = "md",
  theme = "light",
}: {
  size?: "sm" | "md";
  theme?: "light" | "dark";
}) {
  const iconSize = size === "sm" ? "h-6 w-6" : "h-7 w-7";
  const textSize = size === "sm" ? "text-[15px]" : "text-[18px]";
  const textColor = theme === "dark" ? "text-white" : "text-[#0A0A0B]";

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={iconSize}
        aria-hidden="true"
      >
        <rect
          width="32"
          height="32"
          rx="8"
          fill={theme === "dark" ? "#18181B" : "#0A0A0B"}
          stroke={theme === "dark" ? "rgba(255,255,255,0.14)" : "none"}
        />
        <rect x="7.5" y="14" width="3" height="9" rx="1.5" fill="#10B981" />
        <rect x="12.5" y="9" width="3" height="14" rx="1.5" fill="#34D399" />
        <rect x="17.5" y="11.5" width="3" height="11.5" rx="1.5" fill="#A7F3D0" />
        <rect x="22.5" y="7.5" width="2.5" height="15.5" rx="1.25" fill="#FFFFFF" />
      </svg>
      <span className={`font-semibold tracking-[-0.025em] ${textColor} ${textSize}`}>
        Seofonic
      </span>
    </div>
  );
}
