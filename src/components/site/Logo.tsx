import Link from "next/link";
import { BrandLogo } from "../BrandLogo";
import { routes } from "./routes";

export function Logo({ className = "logo" }: { className?: string }) {
  return (
    <Link className={className} href={routes.home} aria-label="Seofonic home">
      <BrandLogo adaptive />
    </Link>
  );
}
