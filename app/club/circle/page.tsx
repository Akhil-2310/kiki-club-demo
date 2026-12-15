import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { TierBadge } from "@/components/trust";
import { affinity, circle, edgeBetween, neighbours, standing, type TrustGraph } from "@/lib/affinity";
import { getTrustGraph } from "@/lib/db";
import { FLAGS, firstName, initials } from "@/lib/format";
import { requireMember } from "@/lib/session";

export const metadata: Metadata = { title: "Your circle" };

export default function CirclePage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <Suspense fallback={<div className="h-[640px] animate-pulse rounded-3xl bg-white" />}>
        <Circle />
      </Suspense>
    </div>
  );
}

async function Circle() {
  const viewer = await requireMember();
  const g = await getTrustGraph();
  // The Kiki team isn't part of the friend graph, so they get the whole club instead.
  if (viewer.role === "staff") return <Network g={g} />;
  const dist = circle(g, viewer.id, 3);
  const first = [...dist].filter(([, d]) => d === 1).map(([id]) => id);
  const second = [...dist].filter(([, d]) => d === 2).map(([id]) => id);
  const third = [...dist].filter(([, d]) => d === 3).length;
  const s = standing(g, viewer.id);

  // People you might know: friends of friends with the most in common.
  const suggestions = second
    .map((id) => ({ m: g.members.get(id)!, a: affinity(g, viewer, g.members.get(id)!) }))
    .sort((x, y) => y.a.score - x.a.score)
    .slice(0, 4);

  return (
    <>
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <p className="eyebrow">The Kiki network</p>
          <h1 className="display mt-1 text-5xl">Your circle</h1>
          <p className="mt-3 max-w-xl text-lg">Everyone here is a friend, or a friend of a friend. This is who you know, and how.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/club/invite" className="btn-wine">Invite a friend</Link>
          <Link href="/club/profile" className="btn-ghost">Improve my matches</Link>
        </div>
      </div>

      <dl className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Friends in the club" value={first.length} tone="bg-sky" />
        <Stat label="Friends of friends" value={second.length} tone="bg-olive" />
        <Stat label="Three steps away" value={third} tone="bg-lilac" />
        <div className="rounded-3xl bg-butter/60 p-5">
          <dt className="text-sm text-wine">Your standing</dt>
          <dd className="mt-1 flex items-center gap-2"><span className="font-display text-4xl font-black text-wine">{s.points}</span><TierBadge g={g} memberId={viewer.id} /></dd>
        </div>
      </dl>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="card self-start overflow-hidden p-2">
          <Graph g={g} viewerId={viewer.id} first={first} second={second} />
        </div>

        <aside className="space-y-5">
          <div className="card p-5">
            <p className="eyebrow">People you might know</p>
            {suggestions.length === 0 ? (
              <p className="mt-3 text-sm text-mute">Add friends to your circle and we&apos;ll suggest people you probably know.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {suggestions.map(({ m, a }) => (
                  <li key={m.id}>
                    <Link href={`/club/members/${m.id}`} className="flex items-start gap-3 rounded-2xl p-2 transition hover:bg-paper">
                      <Avatar name={m.name} size={40} />
                      <div className="min-w-0">
                        <p className="font-semibold text-ink">{m.name} {FLAGS[m.from]}</p>
                        <p className="text-xs text-mute">via {a.mutualIds.map((id) => firstName(g.members.get(id)!.name)).slice(0, 2).join(" & ")}</p>
                        {a.reasons.find((r) => r.kind !== "mutual") && (
                          <p className="mt-1 truncate text-xs text-wine">{a.reasons.find((r) => r.kind !== "mutual")!.icon} {a.reasons.find((r) => r.kind !== "mutual")!.text}</p>
                        )}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="card p-5">
            <p className="eyebrow">Your people</p>
            <ul className="mt-3 space-y-2.5">
              {first.map((id) => {
                const m = g.members.get(id)!;
                return (
                  <li key={id}>
                    <Link href={`/club/members/${id}`} className="flex items-center gap-3 text-sm hover:text-wine">
                      <Avatar name={m.name} size={28} />
                      <span className="font-semibold text-ink">{firstName(m.name)}</span>
                      <span className="truncate text-xs text-mute">{edgeBetween(g, viewer.id, id)?.how}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>
      </div>
    </>
  );
}

/** Club-wide view for the Kiki team: how connected the network is, and who needs an intro. */
function Network({ g }: { g: TrustGraph }) {
  const people = [...g.members.values()].map((m) => ({ m, friends: neighbours(g, m.id).length }));
  const links = people.reduce((n, p) => n + p.friends, 0) / 2;
  const ranked = [...people].sort((a, b) => b.friends - a.friends || a.m.name.localeCompare(b.m.name));
  const loners = people.filter((p) => p.friends <= 1);
  return (
    <>
      <div>
        <p className="eyebrow">Kiki team view</p>
        <h1 className="display mt-1 text-5xl">The club network</h1>
        <p className="mt-3 max-w-xl text-lg">Who knows who across the club. Members with few connections are the ones to introduce around.</p>
      </div>

      <dl className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Members in the network" value={people.length} tone="bg-sky" />
        <Stat label="Connections" value={links} tone="bg-olive" />
        <Stat label="Avg friends each" value={Math.round((links * 2 * 10) / Math.max(people.length, 1)) / 10} tone="bg-lilac" />
        <Stat label="Need an intro" value={loners.length} tone="bg-butter/60" />
      </dl>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="card p-5">
          <p className="eyebrow">Most connected</p>
          <ul className="mt-3 divide-y divide-line">
            {ranked.map(({ m, friends }) => (
              <li key={m.id}>
                <Link href={`/club/members/${m.id}`} className="flex items-center gap-3 py-3 hover:text-wine">
                  <Avatar name={m.name} size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink">{m.name} {FLAGS[m.from]}</span>
                    <span className="block truncate text-xs text-mute">{neighbours(g, m.id).map((id) => firstName(g.members.get(id)!.name)).join(", ") || "No connections yet"}</span>
                  </span>
                  <TierBadge g={g} memberId={m.id} />
                  <span className="w-16 text-right text-sm font-semibold text-wine">{friends} {friends === 1 ? "friend" : "friends"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <aside className="card self-start p-5">
          <p className="eyebrow">Need an intro</p>
          {loners.length === 0 ? (
            <p className="mt-3 text-sm text-mute">Everyone knows at least two people. 🎉</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {loners.map(({ m, friends }) => (
                <li key={m.id}>
                  <Link href={`/club/members/${m.id}`} className="flex items-center gap-3 text-sm hover:text-wine">
                    <Avatar name={m.name} size={28} />
                    <span className="font-semibold text-ink">{m.name}</span>
                    <span className="text-xs text-mute">{friends === 0 ? "no friends yet" : "1 friend"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className={`rounded-3xl ${tone} p-5`}>
      <dt className="text-sm text-wine">{label}</dt>
      <dd className="mt-1 font-display text-4xl font-black text-wine">{value}</dd>
    </div>
  );
}

const NODE_TONES = ["#d7e5f6", "#e6eac0", "#f4d07f", "#eeeaf6", "#d9e5e0"];
const tone = (name: string) => NODE_TONES[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % NODE_TONES.length];

/** Radial graph: you in the middle, friends on the inner ring, friends of friends outside them. */
function Graph({ g, viewerId, first, second }: { g: TrustGraph; viewerId: string; first: string[]; second: string[] }) {
  const W = 720;
  const H = 620;
  const cx = W / 2;
  const cy = H / 2;
  const R1 = 150;
  const R2 = 265;
  const pos = new Map<string, { x: number; y: number; angle: number }>([[viewerId, { x: cx, y: cy, angle: 0 }]]);
  first.forEach((id, i) => {
    const angle = (i / Math.max(first.length, 1)) * Math.PI * 2 - Math.PI / 2;
    pos.set(id, { x: cx + R1 * Math.cos(angle), y: cy + R1 * Math.sin(angle), angle });
  });
  // Friends of friends sit just outside the friend who connects them.
  const parent = new Map(second.map((id) => [id, neighbours(g, id).find((n) => first.includes(n))!]));
  const byParent = new Map<string, string[]>();
  for (const id of second) byParent.set(parent.get(id)!, [...(byParent.get(parent.get(id)!) ?? []), id]);
  const slice = (Math.PI * 2) / Math.max(first.length, 1);
  for (const [p, kids] of byParent) {
    const base = pos.get(p)!.angle;
    kids.forEach((id, i) => {
      const angle = base + (kids.length === 1 ? 0 : (i / (kids.length - 1) - 0.5) * slice * 0.8);
      pos.set(id, { x: cx + R2 * Math.cos(angle), y: cy + R2 * Math.sin(angle), angle });
    });
  }

  const node = (id: string, r: number) => {
    const m = g.members.get(id)!;
    const p = pos.get(id)!;
    const isMe = id === viewerId;
    return (
      <a key={id} href={isMe ? "/club/profile" : `/club/members/${id}`} className="group">
        <title>{`${m.name}${isMe ? " (you)" : ""}`}</title>
        <circle cx={p.x} cy={p.y} r={r + 4} fill="#fff" />
        <circle cx={p.x} cy={p.y} r={r} fill={isMe ? "#631f2e" : tone(m.name)} className="transition-all group-hover:opacity-80" />
        <text x={p.x} y={p.y + r * 0.14} textAnchor="middle" dominantBaseline="middle" fontSize={r * 0.62} fontWeight={800} fill={isMe ? "#fff" : "#631f2e"} style={{ fontFamily: "var(--font-nunito)" }}>
          {initials(m.name)}
        </text>
        <text x={p.x} y={p.y + r + 16} textAnchor="middle" fontSize={12} fontWeight={600} fill="#2a1b1f">
          {isMe ? "You" : firstName(m.name)}
        </text>
      </a>
    );
  };

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Your circle in the club">
      <circle cx={cx} cy={cy} r={R1} fill="none" stroke="#ece7e3" strokeDasharray="4 6" />
      <circle cx={cx} cy={cy} r={R2} fill="none" stroke="#ece7e3" strokeDasharray="4 6" />
      {first.map((id) => (
        <line key={`l-${id}`} x1={cx} y1={cy} x2={pos.get(id)!.x} y2={pos.get(id)!.y} stroke="#a47a86" strokeOpacity={0.45} strokeWidth={2} />
      ))}
      {second.map((id) => (
        <line key={`l-${id}`} x1={pos.get(parent.get(id)!)!.x} y1={pos.get(parent.get(id)!)!.y} x2={pos.get(id)!.x} y2={pos.get(id)!.y} stroke="#a47a86" strokeOpacity={0.25} strokeWidth={1.5} strokeDasharray="3 4" />
      ))}
      {second.map((id) => node(id, 20))}
      {first.map((id) => node(id, 26))}
      {node(viewerId, 34)}
    </svg>
  );
}
