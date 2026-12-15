import Link from "next/link";
import { Suspense } from "react";
import { signOutAction } from "@/lib/actions";
import { getMatchesFor, getUnreadCount } from "@/lib/db";
import { needsMe } from "@/lib/match";
import { getViewer } from "@/lib/session";
import { Avatar } from "./avatar";
import { Logo } from "./logo";
import { NavLink } from "./nav-link";

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between px-6">
        <Logo />
        <Suspense fallback={<div className="h-10 w-44 animate-pulse rounded-full bg-paper" />}>
          <ViewerNav />
        </Suspense>
      </div>
    </header>
  );
}

async function ViewerNav() {
  const viewer = await getViewer();

  if (!viewer) {
    return (
      <nav className="flex items-center gap-2">
        <Link href="/signin" className="px-3 py-2 text-sm font-medium text-ink-2 hover:text-wine">
          Sign in
        </Link>
        <Link href="/join" className="btn-wine !py-2">
          Join the club
        </Link>
      </nav>
    );
  }

  if (viewer.status !== "approved") {
    return (
      <nav className="flex items-center gap-2">
        <NavLink href="/status">Your application</NavLink>
        <SignOut />
      </nav>
    );
  }

  const isStaff = viewer.role === "staff";
  const [matches, unread] = await Promise.all([isStaff ? Promise.resolve([]) : getMatchesFor(viewer.id), getUnreadCount(viewer.id)]);
  const waiting = matches.filter((m) => needsMe(m, viewer.id)).length;

  return (
    <nav className="flex items-center gap-1">
      {isStaff ? (
        // Kiki team: no matches or listing of their own, just the desk, the club and its chats.
        <div className="hidden items-center gap-0.5 md:flex">
          <NavLink href="/kiki">Team desk</NavLink>
          <NavLink href="/club" exact>Homes</NavLink>
          <NavLink href="/club/map">Map</NavLink>
          <NavLink href="/club/messages">
            Messages
            <Badge n={unread} />
          </NavLink>
          <NavLink href="/club/circle">Network</NavLink>
        </div>
      ) : (
        <div className="hidden items-center gap-0.5 md:flex">
          <NavLink href="/club" exact>Find a place</NavLink>
          <NavLink href="/club/map">Map</NavLink>
          <NavLink href="/club/matches">
            Matches
            <Badge n={waiting} />
          </NavLink>
          <NavLink href="/club/messages">
            Messages
            <Badge n={unread} />
          </NavLink>
          <NavLink href="/club/circle">Circle</NavLink>
          <NavLink href="/club/host">List my home</NavLink>
        </div>
      )}
      <div className="ml-2 flex items-center gap-1 border-l border-line pl-3">
        <Link href={isStaff ? "/kiki" : `/club/members/${viewer.id}`} title="Your profile" className="rounded-full transition hover:opacity-80">
          <Avatar name={viewer.name} size={32} />
        </Link>
        <SignOut />
      </div>
    </nav>
  );
}

function Badge({ n }: { n: number }) {
  if (n <= 0) return null;
  return <span className="ml-1.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-wine px-1 text-[10px] font-bold text-white">{n}</span>;
}

function SignOut() {
  return (
    <form action={signOutAction}>
      <button className="px-2 py-2 text-xs font-medium text-mute hover:text-wine">Sign out</button>
    </form>
  );
}
