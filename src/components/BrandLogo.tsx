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
  const base = "/seofonic-wordmark-";
  const sources = (variant: "light" | "dark") =>
    `${base}${variant}-130.webp 1x, ${base}${variant}-260.webp 2x`;

  return (
    <picture>
      {adaptive && (
        <source media="(prefers-color-scheme: dark)" srcSet={sources("dark")} />
      )}
      <source srcSet={sources(theme)} />
      <Image
        src={`${base}${theme}-130.webp`}
        width={size === "sm" ? 112 : 130}
        height={size === "sm" ? 19 : 22}
        alt="Seofonic"
        unoptimized
      />
    </picture>
  );
}
