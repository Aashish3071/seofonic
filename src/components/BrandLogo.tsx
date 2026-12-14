import Image from "next/image";

export function BrandLogo({
  size = "md",
  theme = "light",
  adaptive = false,
}: {
  size?: "sm" | "md";
  theme?: "light" | "dark";
  adaptive?: boolean;
}) {
  return (
    <picture>
      {adaptive && (
        <source media="(prefers-color-scheme: dark)" srcSet="/seofonic-wordmark-dark.png" />
      )}
      <Image
        src={`/seofonic-wordmark-${theme}.png`}
        width={size === "sm" ? 100 : 116}
        height={size === "sm" ? 21 : 24}
        alt="Seofonic"
        unoptimized
      />
    </picture>
  );
}
