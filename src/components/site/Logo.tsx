import Image from "next/image";
import Link from "next/link";
import { routes } from "./routes";

export function Logo({ className = "logo" }: { className?: string }) {
  return (
    <Link className={className} href={routes.home} aria-label="Seofonic home">
      <Image
        className="logo__mark"
        src="/seofonic-logo-mark.png"
        width={28}
        height={28}
        alt=""
        unoptimized
      />
      <span className="logo__word">Seofonic</span>
    </Link>
  );
}
