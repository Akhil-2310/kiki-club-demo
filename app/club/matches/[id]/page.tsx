import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { Progress, StatusPill } from "@/components/match-status";
import { SubmitButton } from "@/components/submit-button";
import { AffinityCard, TierBadge } from "@/components/trust";
import { payAction, respondToIntroAction } from "@/lib/actions";
import { type TrustGraph, affinity } from "@/lib/affinity";
import { getMatch, getMatchConversationId, getReviews, getTrustGraph, type HydratedMatch } from "@/lib/db";
import { FLAGS, firstName, fmtDate, fmtRange, gbp, nightsBetween } from "@/lib/format";
import { quote } from "@/lib/pricing";
import { requireClubMember } from "@/lib/session";
import type { Member } from "@/lib/types";
import { Agreement } from "./agreement";
import { ReviewForm } from "./review-form";

export const metadata: Metadata = { title: "Match" };

export default function MatchPage(props: PageProps<"/club/matches/[id]">) {
  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <Link href="/club/matches" className="text-sm font-medium text-mute hover:text-wine">← All matches</Link>
      <Suspense fallback={<div className="mt-6 h-96 animate-pulse rounded-3xl bg-white" />}>
        <Match params={props.params} />
      </Suspense>
    </div>
  );
}

async function Match({ params }: { params: PageProps<"/club/matches/[id]">["params"] }) {
  const viewer = await requireClubMember();
  const { id } = await params;
  const m = await getMatch(id);
  if (!m || (m.guestId !== viewer.id && m.hostId !== viewer.id)) notFound();
  const isGuest = m.guestId === viewer.id;
  const other = isGuest ? m.host : m.guest;
  const [matchReviews, g, chatId] = await Promise.all([getReviews({ matchId: m.id }), getTrustGraph(), getMatchConversationId(m.id)]);
  const reviewed = matchReviews.some((r) => r.authorId === viewer.id);

  return (
    <div className="mt-6">
      <div className="card flex flex-col overflow-hidden sm:flex-row">
        <div className="relative h-48 shrink-0 sm:h-auto sm:w-56">
          <Image src={m.listing.photos[0]} alt="" fill sizes="224px" className="object-cover" />
        </div>
        <div className="flex-1 p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="eyebrow">{isGuest ? "Your stay" : "Your guest"} · {m.listing.area}</p>
              <Link href={`/club/listings/${m.listing.id}`} className="mt-1 block text-2xl font-bold text-wine hover:underline">{m.listing.title}</Link>
              <p className="mt-1 text-sm">{fmtRange(m.startDate, m.endDate)} · {nightsBetween(m.startDate, m.endDate)} nights · {gbp(m.listing.nightlyRate)}/night</p>
            </div>
            <StatusPill status={m.status} />
          </div>
          <div className="mt-6"><Progress status={m.status} /></div>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_300px]">
        <div className="space-y-6">
          <Stage m={m} viewer={viewer} isGuest={isGuest} other={other} reviewed={reviewed} g={g} />
          <div className="rounded-3xl border-2 border-dashed border-line p-6">
            <p className="text-sm font-semibold text-ink">{isGuest ? "Your note to the host" : `${firstName(m.guest.name)}'s note`} · {fmtDate(m.createdAt)}</p>
            <p className="mt-2 leading-relaxed">&ldquo;{m.guestNote}&rdquo;</p>
          </div>
        </div>
        <aside className="space-y-5">
          <PartyCard label={isGuest ? "Your host" : "Your guest"} member={other} g={g} chatId={chatId} />
          <MoneyCard m={m} isGuest={isGuest} />
        </aside>
      </div>
    </div>
  );
}

function Stage({ m, viewer, isGuest, other, reviewed, g }: { m: HydratedMatch; viewer: Member; isGuest: boolean; other: Member; reviewed: boolean; g: TrustGraph }) {
  const q = quote(m.listing.nightlyRate, nightsBetween(m.startDate, m.endDate));

  if (m.status === "requested") {
    return (
      <TeamCard title={isGuest ? "Request sent — we're on it!" : `${firstName(m.guest.name)} wants to stay at yours`}>
        {isGuest
          ? `The Kiki team is checking in with ${firstName(m.host.name)} and will introduce you properly within a day or two.`
          : `We're getting to know ${firstName(m.guest.name)}'s request first, then we'll make a proper intro. You'll always get the final say.`}
      </TeamCard>
    );
  }
  if (m.status === "declined") {
    return <TeamCard title="This one didn't work out">No worries — nothing was signed or paid. There are plenty more places (and people) in the club.</TeamCard>;
  }
  if (m.status === "introduced") {
    const mine = isGuest ? m.guestOk : m.hostOk;
    const theirs = isGuest ? m.hostOk : m.guestOk;
    const them = firstName(other.name);
    const a = g.members.has(other.id) ? affinity(g, viewer, other) : null;
    return (
      <div className="space-y-6">
        {a ? (
          <AffinityCard g={g} viewer={viewer} other={other} a={a} opening={isGuest ? `${them} would love to have you!` : `${them} wants to stay in your home!`} />
        ) : (
          <TeamCard title={`${firstName(m.guest.name)}, meet ${firstName(m.host.name)}!`}>{m.kikiNote}</TeamCard>
        )}
        <div className="card p-6">
          <p className="text-xl font-bold text-wine">Happy to go ahead?</p>
          <p className="mt-1 text-sm">Once you&apos;re both in, we&apos;ll send over the sublet agreement to sign.</p>
          <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
            <Consent name="You" ok={mine} />
            <Consent name={firstName(other.name)} ok={theirs} />
          </div>
          {!mine && (
            <form action={respondToIntroAction} className="mt-6 flex flex-wrap gap-3">
              <input type="hidden" name="matchId" value={m.id} />
              <SubmitButton name="decision" value="yes" className="btn-wine" pendingText="Saving…">Yes, let&apos;s do it!</SubmitButton>
              <button name="decision" value="decline" className="btn-ghost">Not this time</button>
            </form>
          )}
          {mine && !theirs && <p className="mt-5 text-sm text-mute">Waiting on {firstName(other.name)} — we&apos;ll give them a gentle nudge.</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {m.status === "payment" && (
        <div className="rise card p-6">
          <p className="text-xl font-bold text-wine">{isGuest ? "Last step: lock it in" : `Waiting for ${firstName(m.guest.name)} to pay`}</p>
          <p className="mt-1 text-sm">
            {isGuest
              ? "Pay your deposit and rent to Kiki to confirm your stay. Your deposit comes back after you move out."
              : "Agreement signed! As soon as the deposit and rent come in, the stay is confirmed."}
          </p>
          {isGuest && (
            <form action={payAction} className="mt-5 flex flex-wrap items-center gap-4">
              <input type="hidden" name="matchId" value={m.id} />
              <SubmitButton className="btn-wine px-6 py-3" pendingText="Processing…">Pay {gbp(q.guestDueNow)}</SubmitButton>
              <span className="text-xs text-mute">Demo only — no card is charged.</span>
            </form>
          )}
        </div>
      )}
      {m.status === "confirmed" && (
        <div className="rise rounded-3xl bg-wine p-8 text-white">
          <p className="text-4xl">🎉</p>
          <p className="mt-3 font-display text-3xl font-extrabold">
            {isGuest ? `You're moving into ${m.listing.area} on ${fmtDate(m.startDate)}!` : `${firstName(m.guest.name)} moves in on ${fmtDate(m.startDate)}!`}
          </p>
          <p className="mt-3 text-white/80">
            {isGuest
              ? `Paid ${m.paidAt ? fmtDate(m.paidAt) : ""}. We'll connect you with ${firstName(m.host.name)} about keys a few days before.`
              : `Deposit and rent received. We'll pay you ${gbp(q.hostPayout)} shortly after move-in.`}
          </p>
        </div>
      )}
      {m.status === "confirmed" && !reviewed && <ReviewForm matchId={m.id} otherName={firstName(other.name)} />}
      {m.status === "confirmed" && reviewed && <p className="rounded-3xl bg-olive/60 px-6 py-4 text-sm font-medium text-wine">You signed their guest book. Thanks for helping keep the club great 💛</p>}
      <Agreement m={m} viewerName={viewer.name} isGuest={isGuest} />
    </div>
  );
}

function TeamCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-3xl bg-butter/40 p-7">
      <p className="text-sm font-semibold text-wine-soft">From the Kiki team</p>
      <p className="mt-2 font-display text-3xl font-extrabold text-wine">{title}</p>
      <p className="mt-3 leading-relaxed">{children}</p>
    </div>
  );
}

function Consent({ name, ok }: { name: string; ok: boolean }) {
  return (
    <div className={`flex items-center gap-2 rounded-2xl px-4 py-3 font-medium ${ok ? "bg-olive text-wine" : "bg-paper text-mute"}`}>
      <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] ${ok ? "bg-wine text-white" : "border-2 border-line"}`}>{ok ? "✓" : ""}</span>
      {name} {ok ? "is in!" : "deciding"}
    </div>
  );
}

function PartyCard({ label, member, g, chatId }: { label: string; member: Member; g: TrustGraph; chatId?: string }) {
  return (
    <div className="card p-5">
      <p className="eyebrow">{label}</p>
      <Link href={`/club/members/${member.id}`} className="group mt-3 flex items-center gap-3">
        <Avatar name={member.name} size={44} />
        <div>
          <p className="font-semibold text-ink group-hover:text-wine">{member.name} {FLAGS[member.from]}</p>
          <p className="text-sm text-mute">{member.occupation} · {member.area}</p>
        </div>
      </Link>
      <div className="mt-4 flex items-center justify-between">
        <span className="text-xs text-mute">In the club since {fmtDate(member.createdAt)}</span>
        {g.members.has(member.id) && <TierBadge g={g} memberId={member.id} />}
      </div>
      {chatId ? (
        <Link href={`/club/messages/${chatId}`} className="btn-ghost mt-4 w-full">💬 Open your chat</Link>
      ) : (
        <p className="mt-4 rounded-2xl bg-paper px-3 py-2 text-xs text-mute">Your chat opens once Kiki makes the intro.</p>
      )}
    </div>
  );
}

function MoneyCard({ m, isGuest }: { m: HydratedMatch; isGuest: boolean }) {
  const q = quote(m.listing.nightlyRate, nightsBetween(m.startDate, m.endDate));
  return (
    <div className="card p-5">
      <p className="eyebrow">{isGuest ? "You pay Kiki" : "Kiki pays you"}</p>
      <p className="mt-2 font-display text-4xl font-black text-wine">{gbp(isGuest ? q.guestDueNow : q.hostPayout)}</p>
      <dl className="mt-4 space-y-1.5 border-t border-line pt-4 text-sm">
        <div className="flex justify-between"><dt>Rent · {q.nights} nights</dt><dd className="font-semibold text-ink">{gbp(q.rent)}</dd></div>
        {isGuest ? (
          <div className="flex justify-between"><dt>Refundable deposit</dt><dd className="font-semibold text-ink">+{gbp(q.deposit)}</dd></div>
        ) : (
          <div className="flex justify-between"><dt>Kiki fee</dt><dd className="font-semibold text-ink">−{gbp(q.hostFee)}</dd></div>
        )}
      </dl>
      <p className="mt-4 text-xs leading-relaxed text-mute">
        {isGuest ? "Paid upfront to lock in your stay. Deposit returned after move-out." : "Paid shortly after move-in, no matter what — the Kiki guarantee."}
      </p>
    </div>
  );
}
