"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, children, exact = false }: { href: string; children: React.ReactNode; exact?: boolean }) {
  const path = usePathname();
  const active = exact ? path === href : path.startsWith(href);
  return (
    <Link
      href={href}
      className={`relative inline-flex items-center rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${active ? "bg-wine/[0.07] text-wine" : "text-ink-2 hover:text-wine"}`}
    >
      {children}
    </Link>
  );
}
