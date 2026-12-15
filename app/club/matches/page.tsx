import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { StatusPill } from "@/components/match-status";
import { getMatchesFor, type HydratedMatch } from "@/lib/db";
import { FLAGS, firstName, fmtRange } from "@/lib/format";
import { needsMe } from "@/lib/match";
import { requireClubMember } from "@/lib/session";

export const metadata: Metadata = { title: "Matches" };

export default function MatchesPage() {
  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <h1 className="display text-5xl">Your matches</h1>
      <p className="mt-3 text-lg">Every stay goes through the Kiki team, so you&apos;re never dealing with a stranger.</p>
      <Suspense fallback={<div className="mt-10 h-64 animate-pulse rounded-3xl bg-white" />}>
        <Matches />
      </Suspense>
    </div>
  );
}

async function Matches() {
  const viewer = await requireClubMember();
  const matches = await getMatchesFor(viewer.id);
  return (
    <div className="mt-10 space-y-12">
      <Group title="Places I've requested" empty="You haven't requested anywhere yet." matches={matches.filter((m) => m.guestId === viewer.id)} viewerId={viewer.id} role="guest" />
      <Group title="Requests for my place" empty="When someone requests to stay at yours, it'll show up here." matches={matches.filter((m) => m.hostId === viewer.id)} viewerId={viewer.id} role="host" />
    </div>
  );
}

function Group({ title, empty, matches, viewerId, role }: { title: string; empty: string; matches: HydratedMatch[]; viewerId: string; role: "guest" | "host" }) {
  return (
    <section>
      <h2 className="text-lg font-bold text-wine">{title}</h2>
      {matches.length === 0 ? (
        <div className="card mt-4 p-10 text-center">
          {empty}
          <div><Link href={role === "guest" ? "/club" : "/club/host"} className="btn-ghost mt-5">{role === "guest" ? "Find a place" : "List my home"}</Link></div>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {matches.map((m) => {
            const other = role === "guest" ? m.host : m.guest;
            return (
              <li key={m.id}>
                <Link href={`/club/matches/${m.id}`} className="card flex items-center gap-4 p-3 pr-5 transition hover:-translate-y-0.5 hover:shadow-lg">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-line">
                    <Image src={m.listing.photos[0]} alt="" fill sizes="80px" className="object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-ink">{m.listing.title}</p>
                    <p className="text-sm text-mute">{m.listing.area} · {fmtRange(m.startDate, m.endDate)}</p>
                    <p className="mt-1.5 flex items-center gap-2 text-sm">
                      <Avatar name={other.name} size={20} />
                      {role === "guest" ? `${firstName(other.name)}'s ${m.listing.type}` : `${firstName(other.name)} wants to stay`} {FLAGS[other.from]}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <StatusPill status={m.status} />
                    {needsMe(m, viewerId) && <span className="text-xs font-bold text-wine">Your turn →</span>}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
