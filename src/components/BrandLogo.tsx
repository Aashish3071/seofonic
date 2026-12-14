import Image from "next/image";

export function BrandLogo({
  size = "md",
  theme = "light",
}: {
  size?: "sm" | "md";
  theme?: "light" | "dark";
}) {
  const iconSize = size === "sm" ? 28 : 32;
  const textSize = size === "sm" ? "text-[16px]" : "text-[19px]";
  const textColor = theme === "dark" ? "text-white" : "text-slate-950";

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <Image
        className={theme === "dark" ? "shrink-0 brightness-200" : "shrink-0"}
        src="/seofonic-logo-mark.png"
        width={iconSize}
        height={iconSize}
        alt=""
        unoptimized
      />
      <span className={`font-bold tracking-tight ${textColor} ${textSize}`}>
        Seofonic
      </span>
    </div>
  );
}
