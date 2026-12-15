import Link from "next/link";
import { type Affinity, type EdgeKind, type TrustGraph, edgeBetween, mutualFriendNote, standing } from "@/lib/affinity";
import { FLAGS, firstName } from "@/lib/format";
import type { Member } from "@/lib/types";
import { Avatar } from "./avatar";

const EDGE_LABEL: Record<EdgeKind, string> = {
  friend: "friends",
  flatmate: "flatmates",
  uni: "uni",
  colleague: "work",
  family: "family",
  teammate: "teammates",
  vouch: "vouched",
  stay: "stayed",
};

export function TierBadge({ g, memberId, className = "" }: { g: TrustGraph; memberId: string; className?: string }) {
  const { tier } = standing(g, memberId);
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${tier.tone} ${className}`}>{tier.name}</span>;
}

/** You → Sophie → Emma, with how each pair knows each other. */
export function ConnectionPath({ g, path, viewerId }: { g: TrustGraph; path: string[]; viewerId: string }) {
  return (
    <ol className="flex flex-wrap items-center gap-y-3">
      {path.map((id, i) => {
        const m = g.members.get(id)!;
        const edge = i > 0 ? edgeBetween(g, path[i - 1], id) : undefined;
        return (
          <li key={id} className="flex items-center">
            {edge && (
              <span className="mx-1.5 flex flex-col items-center" title={edge.how}>
                <span className="text-[10px] font-semibold uppercase tracking-wide text-wine-soft">{EDGE_LABEL[edge.kind]}</span>
                <span className="h-px w-10 bg-wine-soft/50" />
              </span>
            )}
            <Link href={id === viewerId ? "/club/profile" : `/club/members/${id}`} className="flex items-center gap-2 rounded-full bg-white py-1 pr-3 pl-1 shadow-sm transition hover:shadow">
              <Avatar name={m.name} size={28} />
              <span className="text-sm font-semibold text-ink">{id === viewerId ? "You" : firstName(m.name)}</span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * "Why you'd click": Kiki's mutual-friend note plus the facts behind it.
 * `opening` is the first line of the note, e.g. "Emma wants to stay in your home!".
 */
export function AffinityCard({ g, viewer, other, a, opening, compact = false }: { g: TrustGraph; viewer: Member; other: Member; a: Affinity; opening: string; compact?: boolean }) {
  const note = mutualFriendNote(g, viewer, other, a, opening);
  const them = firstName(other.name);
  return (
    <section className="overflow-hidden rounded-3xl bg-lilac">
      <div className="p-6 sm:p-7">
        <div className="flex items-center gap-2 text-sm font-semibold text-wine-soft">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-wine text-[11px] text-white">K</span>
          Kiki, your mutual friend
        </div>
        <p className="mt-3 font-display text-lg leading-snug font-bold text-wine sm:text-xl">{note}</p>

        {!compact && a.reasons.length > 0 && (
          <ul className="mt-6 grid gap-2 sm:grid-cols-2">
            {a.reasons.slice(0, 6).map((r) => (
              <li key={r.text} className="flex gap-3 rounded-2xl bg-white/70 px-4 py-3 text-sm leading-snug">
                <span className="text-base">{r.icon}</span>
                <span>{r.text}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {(a.path && a.path.length > 1) || a.mutualIds.length ? (
        <div className="flex flex-col gap-4 border-t border-wine/10 bg-white/40 px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          {a.path && a.path.length > 1 && (
            <div>
              <p className="mb-2 text-xs font-semibold tracking-wide text-wine-soft uppercase">How you&apos;re connected</p>
              <ConnectionPath g={g} path={a.path} viewerId={viewer.id} />
            </div>
          )}
          {a.mutualIds.length > 0 && (
            <div className="sm:text-right">
              <p className="mb-2 text-xs font-semibold tracking-wide text-wine-soft uppercase">Mutuals with {them}</p>
              <div className="flex -space-x-2 sm:justify-end">
                {a.mutualIds.slice(0, 5).map((id) => (
                  <Link key={id} href={`/club/members/${id}`} title={g.members.get(id)!.name} className="rounded-full ring-2 ring-lilac transition hover:z-10 hover:-translate-y-0.5">
                    <Avatar name={g.members.get(id)!.name} size={34} />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}

/** One-line trust hint for cards: "🤝 2 mutuals" or "Friend of a friend". */
export function trustHint(a: Affinity): string | null {
  if (a.known) return "🫶 You know them";
  if (a.mutualIds.length) return `🤝 ${a.mutualIds.length} mutual${a.mutualIds.length > 1 ? "s" : ""}`;
  if (a.path && a.path.length === 4) return "🔗 3 steps away";
  const strong = a.reasons.find((r) => r.kind === "origin" || r.kind === "chapter" || r.kind === "uni");
  return strong ? `${strong.icon} ${strong.text.replace(/^You (both |were both |'re both |'ve both )/, "Both ")}` : null;
}

export function MemberChip({ m, href }: { m: Member; href?: string }) {
  const inner = (
    <>
      <Avatar name={m.name} size={22} />
      <span>{firstName(m.name)} {FLAGS[m.from]}</span>
    </>
  );
  return href ? (
    <Link href={href} className="chip !bg-white !py-1 !pl-1 shadow-sm hover:text-wine">{inner}</Link>
  ) : (
    <span className="chip !bg-white !py-1 !pl-1 shadow-sm">{inner}</span>
  );
}
