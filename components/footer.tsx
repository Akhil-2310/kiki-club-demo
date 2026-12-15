import Link from "next/link";
import { Logo } from "./logo";

export function Footer() {
  return (
    <footer className="mt-24 bg-wine text-white/80">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 sm:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs text-sm leading-relaxed">
            London&apos;s invite-only sublet club. Host while you travel, stay while you settle in.
          </p>
        </div>
        <div className="space-y-2 text-sm">
          <p className="font-semibold text-white">Club</p>
          <Link href="/join" className="block hover:text-white">How to join</Link>
          <Link href="/signin" className="block hover:text-white">Sign in</Link>
          <Link href="/#faq" className="block hover:text-white">FAQs</Link>
        </div>
        <div className="space-y-2 text-sm">
          <p className="font-semibold text-white">Members</p>
          <Link href="/club" className="block hover:text-white">Find a place</Link>
          <Link href="/club/host" className="block hover:text-white">List my home</Link>
          <Link href="/club/invite" className="block hover:text-white">Invite a friend</Link>
        </div>
      </div>
    </footer>
  );
}
