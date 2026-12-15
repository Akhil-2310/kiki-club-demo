import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { ListingCard } from "@/components/listing-card";
import { SubmitButton } from "@/components/submit-button";
import { AffinityCard, MemberChip, TierBadge } from "@/components/trust";
import { removeConnectionAction, startConversationAction } from "@/lib/actions";
import { affinity, edgeBetween, neighbours, standing } from "@/lib/affinity";
import { getListings, getReviews, getTrustGraph } from "@/lib/db";
import { COUNTRIES, FLAGS, firstName, fmtDate } from "@/lib/format";
import { requireMember } from "@/lib/session";
import { KnowForm } from "./know-form";

export const metadata: Metadata = { title: "Member" };

export default function MemberPage(props: PageProps<"/club/members/[id]">) {
  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <Suspense fallback={<div className="h-[600px] animate-pulse rounded-3xl bg-white" />}>
        <Profile params={props.params} />
      </Suspense>
    </div>
  );
}

async function Profile({ params }: { params: PageProps<"/club/members/[id]">["params"] }) {
  const viewer = await requireMember();
  const { id } = await params;
  const g = await getTrustGraph();
  const m = g.members.get(id);
  if (!m) notFound();

  const self = m.id === viewer.id;
  const them = firstName(m.name);
  const [guestbook, allListings] = await Promise.all([getReviews({ subjectId: m.id }), getListings()]);
  const places = allListings.filter((l) => l.hostId === m.id);
  const a = self || viewer.role === "staff" ? null : affinity(g, viewer, m);
  const known = self ? undefined : edgeBetween(g, viewer.id, m.id);
  const s = standing(g, m.id);
  const friends = neighbours(g, m.id).map((fid) => ({ m: g.members.get(fid)!, edge: edgeBetween(g, m.id, fid)! }));
  const voucher = m.vouchedBy === "kiki" ? "the Kiki team" : m.vouchedBy ? g.members.get(m.vouchedBy)?.name : undefined;

  return (
    <>
      <header className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-5">
          <Avatar name={m.name} size={96} />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="display text-4xl sm:text-5xl">{m.name}</h1>
              <span className="text-3xl">{FLAGS[m.from]}</span>
            </div>
            <p className="mt-1 text-mute">{m.occupation} · lives in {m.area}{m.hometown ? ` · from ${m.hometown}` : ""}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <TierBadge g={g} memberId={m.id} />
              {voucher && <span className="chip !bg-sky/70 !text-wine">🤝 Vouched for by {voucher}</span>}
              <span className="chip !bg-white">In the club since {fmtDate(m.createdAt)}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-start gap-2">
          {self ? (
            <Link href="/club/profile" className="btn-wine">Edit my profile</Link>
          ) : (
            <>
              <form action={startConversationAction}>
                <input type="hidden" name="memberId" value={m.id} />
                <SubmitButton className="btn-wine" pendingText="Opening…">Message {them}</SubmitButton>
              </form>
              {viewer.role === "staff" ? null : known ? (
                <form action={removeConnectionAction} className="flex items-center gap-2 rounded-full bg-olive px-4 py-2 text-sm font-medium text-wine">
                  <input type="hidden" name="memberId" value={m.id} />
                  🫶 In your circle
                  {known.kind !== "vouch" && known.kind !== "stay" && <button className="text-xs text-wine-soft underline">remove</button>}
                </form>
              ) : (
                <KnowForm memberId={m.id} firstName={them} />
              )}
            </>
          )}
        </div>
      </header>

      {a && (
        <div className="mt-10">
          <AffinityCard g={g} viewer={viewer} other={m} a={a} opening={a.score >= 40 ? `You and ${them} would get on.` : `Meet ${them}.`} />
        </div>
      )}

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-8">
          {m.about && <p className="text-lg leading-relaxed">{m.about}</p>}

          <section>
            <h2 className="text-lg font-bold text-wine">{self ? "Your" : `${them}'s`} guest book</h2>
            {guestbook.length === 0 ? (
              <p className="card mt-4 p-8 text-center text-mute">No entries yet. They appear here after a Kiki stay.</p>
            ) : (
              <ul className="mt-4 space-y-4">
                {guestbook.map((r) => (
                  <li key={r.id} className="card p-6">
                    <div className="flex flex-wrap gap-1.5">
                      {r.highlights.map((h) => <span key={h} className="chip !bg-butter/50 !text-wine">{h}</span>)}
                    </div>
                    <blockquote className="mt-3 font-display text-lg leading-snug font-bold text-ink">&ldquo;{r.body}&rdquo;</blockquote>
                    <div className="mt-4 flex items-center gap-2 text-sm text-mute">
                      <Avatar name={r.author.name} size={24} />
                      <Link href={`/club/members/${r.author.id}`} className="font-semibold text-ink hover:text-wine">{firstName(r.author.name)} {FLAGS[r.author.from]}</Link>
                      {r.authorRole === "host" ? `hosted ${them}` : `stayed with ${them}`} in {r.area} · {r.nights} nights
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {places.length > 0 && (
            <section>
              <h2 className="text-lg font-bold text-wine">{self ? "Your places" : `${them}'s places`}</h2>
              <div className="mt-4 grid gap-6 sm:grid-cols-2">
                {places.map((l) => <ListingCard key={l.id} listing={l} mine={self} />)}
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-5">
          <div className="card p-5">
            <p className="eyebrow">Life so far</p>
            <ul className="mt-3 space-y-2 text-sm">
              {m.hometown && <li>🏡 Grew up in {m.hometown}</li>}
              {m.university && <li>🎓 {m.university}</li>}
              {m.chapters.map((c) => (
                <li key={`${c.place}${c.from}`}>✈️ {c.what.charAt(0).toUpperCase() + c.what.slice(1)} in {c.place}, {c.from === c.to ? c.from : `${c.from}–${c.to}`}</li>
              ))}
              {!m.hometown && !m.university && m.chapters.length === 0 && <li className="text-mute">{COUNTRIES.find((c) => c.code === m.from)?.label}</li>}
            </ul>
            {m.spots.length > 0 && (
              <>
                <p className="eyebrow mt-5">Regular at</p>
                <div className="mt-2 flex flex-wrap gap-1.5">{m.spots.map((x) => <span key={x} className="chip">📍 {x}</span>)}</div>
              </>
            )}
            {m.interests.length > 0 && (
              <>
                <p className="eyebrow mt-5">Into</p>
                <div className="mt-2 flex flex-wrap gap-1.5">{m.interests.map((x) => <span key={x} className="chip">{x}</span>)}</div>
              </>
            )}
          </div>

          <div className="card p-5">
            <p className="eyebrow">Kiki standing</p>
            <p className="mt-2 font-display text-3xl font-black text-wine">{s.points} <span className="text-base font-bold text-mute">points</span></p>
            {s.next && <p className="text-sm text-mute">{s.next.min - s.points} to {s.next.name}</p>}
            <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
              {([["Hosted", s.breakdown.hosted], ["Stayed", s.breakdown.stayed], ["Vouched for", s.breakdown.vouched], ["Circle", s.breakdown.friends]] as const).map(([k, v]) => (
                <div key={k} className="rounded-2xl bg-paper px-3 py-2"><dt className="text-xs text-mute">{k}</dt><dd className="font-bold text-ink">{v}</dd></div>
              ))}
            </dl>
          </div>

          {friends.length > 0 && (
            <div className="card p-5">
              <p className="eyebrow">{self ? "Your" : `${them}'s`} circle</p>
              <ul className="mt-3 space-y-2.5">
                {friends.map(({ m: f, edge }) => (
                  <li key={f.id} className="flex items-center justify-between gap-3 text-sm">
                    <MemberChip m={f} href={f.id === viewer.id ? "/club/profile" : `/club/members/${f.id}`} />
                    <span className="truncate text-right text-xs text-mute" title={edge.how}>{edge.how}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
