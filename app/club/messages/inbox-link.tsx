"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function InboxLink({ href, children }: { href: string; children: React.ReactNode }) {
  const active = usePathname() === href;
  return (
    <Link href={href} className={`flex items-center gap-3 rounded-2xl px-3 py-3 transition ${active ? "bg-lilac" : "hover:bg-paper"}`}>
      {children}
    </Link>
  );
}
