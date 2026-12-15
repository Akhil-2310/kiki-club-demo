import Image from "next/image";
import Link from "next/link";
import merlot from "@/public/brand/kiki-logo-merlot.png";
import white from "@/public/brand/kiki-logo-white.png";

/** Kiki Club wordmark: merlot on light backgrounds, white on wine. Assets from kiki.club, in public/brand. */
export function Logo({ light = false, className = "" }: { light?: boolean; className?: string }) {
  return (
    <Link href="/" aria-label="Kiki Club home" className={`inline-flex items-center transition-opacity hover:opacity-80 ${className}`}>
      <Image src={light ? white : merlot} alt="Kiki Club" priority={!light} className="h-[22px] w-auto sm:h-[24px]" />
    </Link>
  );
}
