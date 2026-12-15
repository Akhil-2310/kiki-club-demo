import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { AffinityCard, TierBadge } from "@/components/trust";
import { affinity } from "@/lib/affinity";
import { getListing, getMatchesFor, getReviews, getTrustGraph } from "@/lib/db";
import { FLAGS, firstName, fmtDate, fmtRange, gbp } from "@/lib/format";
import { requireMember } from "@/lib/session";
import { RequestForm } from "./request-form";

export const metadata: Metadata = { title: "Place" };

export default function ListingPage(props: PageProps<"/club/listings/[id]">) {
  return (
    <Suspense fallback={<div className="mx-auto mt-10 h-[520px] max-w-6xl animate-pulse rounded-3xl bg-line" />}>
      <Listing {...props} />
    </Suspense>
  );
}

async function Listing({ params, searchParams }: PageProps<"/club/listings/[id]">) {
  const viewer = await requireMember();
  const { id } = await params;
  const isNew = (await searchParams).new === "1";
  const listing = await getListing(id);
  if (!listing) notFound();

  const host = listing.host;
  const isHost = listing.hostId === viewer.id;
  const [myMatches, reviews, g] = await Promise.all([getMatchesFor(viewer.id), getReviews({ subjectId: host.id }), getTrustGraph()]);
  const isStaff = viewer.role === "staff";
  const a = !isHost && !isStaff && g.members.has(host.id) ? affinity(g, viewer, g.members.get(host.id)!) : null;
  const forThis = myMatches.filter((m) => m.listingId === listing.id);
  const existing = forThis.find((m) => m.guestId === viewer.id && m.status !== "declined");

  const facts = [
    listing.type === "room" ? "Private room" : "Whole home",
    `${listing.bedrooms} bedroom${listing.bedrooms === 1 ? "" : "s"}`,
    listing.type === "room" ? `${listing.flatmates} flatmate${listing.flatmates === 1 ? "" : "s"}` : "Just you",
  ];

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <Link href="/club" className="text-sm font-medium text-mute hover:text-wine">← All places</Link>

      {isNew && (
        <div className="rise mt-5 rounded-3xl bg-olive px-6 py-4 font-medium text-wine">
          🎉 Your place is live! We&apos;ll let you know as soon as someone in the club requests to stay.
        </div>
      )}

      <div className="mt-5 grid h-[300px] gap-3 sm:h-[460px] sm:grid-cols-[2fr_1fr] sm:grid-rows-2">
        {listing.photos.slice(0, 3).map((src, i) => (
          <div key={src} className={`relative overflow-hidden rounded-3xl bg-line ${i === 0 ? "sm:row-span-2" : "hidden sm:block"}`}>
            <Image src={src} alt={`${listing.title} — photo ${i + 1}`} fill priority={i === 0} sizes={i === 0 ? "66vw" : "33vw"} className="object-cover" />
          </div>
        ))}
      </div>

      <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_380px]">
        <div>
          <p className="eyebrow">{firstName(host.name)}&apos;s {listing.type} {FLAGS[host.from]} · {listing.area}, London</p>
          <h1 className="display mt-2 text-4xl sm:text-5xl">{listing.title}</h1>
          <div className="mt-5 flex flex-wrap gap-2">{facts.map((f) => <span key={f} className="chip !bg-white !text-sm shadow-sm">{f}</span>)}</div>

          <p className="mt-8 text-lg leading-relaxed">{listing.description}</p>

          {a && (
            <div className="mt-10">
              <AffinityCard g={g} viewer={viewer} other={g.members.get(host.id)!} a={a} opening={`${firstName(host.name)}'s ${listing.type === "room" ? "room" : "place"} could be your London landing pad.`} />
            </div>
          )}

          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            <div className="rounded-3xl bg-white p-6">
              <h2 className="font-semibold text-wine">What&apos;s included</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {listing.amenities.map((a) => <li key={a} className="chip">{a}</li>)}
              </ul>
            </div>
            <div className="rounded-3xl bg-butter/30 p-6">
              <h2 className="font-semibold text-wine">House notes from {firstName(host.name)}</h2>
              <p className="mt-2 leading-relaxed">{listing.houseNotes || "Make yourself at home!"}</p>
            </div>
          </div>

          <div className="mt-10 card p-6">
            <div className="flex items-center gap-4">
              <Avatar name={host.name} size={56} />
              <div className="flex-1">
                <Link href={`/club/members/${host.id}`} className="text-lg font-semibold text-ink hover:text-wine">{host.name} {FLAGS[host.from]}</Link>
                <p className="text-sm text-mute">{host.occupation} · in the club since {fmtDate(host.createdAt)}</p>
              </div>
              {g.members.has(host.id) && <TierBadge g={g} memberId={host.id} />}
            </div>
            {listing.hostVoucher && (
              <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-sky/60 px-3 py-1.5 text-sm font-medium text-wine">
                🤝 Vouched for by {listing.hostVoucher}
              </p>
            )}
            {reviews.length > 0 && (
              <div className="mt-6 space-y-4 border-t border-line pt-6">
                <p className="text-sm font-semibold text-ink">From {firstName(host.name)}&apos;s guest book</p>
                {reviews.slice(0, 3).map((r) => (
                  <blockquote key={r.id} className="text-[15px] leading-relaxed">
                    &ldquo;{r.body}&rdquo; <span className="text-sm text-mute">— {firstName(r.author.name)} {FLAGS[r.author.from]}</span>
                  </blockquote>
                ))}
                <Link href={`/club/members/${host.id}`} className="inline-block text-sm font-semibold text-wine hover:underline">See {firstName(host.name)}&apos;s profile →</Link>
              </div>
            )}
          </div>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card p-6">
            <p><span className="font-display text-4xl font-black text-wine">{gbp(listing.nightlyRate)}</span> <span className="text-mute">/ night</span></p>
            <p className="mt-1 text-sm text-mute">Available {fmtRange(listing.availableFrom, listing.availableTo)}</p>
            <div className="mt-5 border-t border-line pt-5">
              {isStaff ? (
                <>
                  <p className="font-semibold text-ink">Kiki team view</p>
                  <p className="mt-1 text-sm">Members request stays here; you matchmake them on the team desk.</p>
                  <Link href="/kiki" className="btn-ghost mt-4 w-full">Open team desk</Link>
                </>
              ) : isHost ? (
                <>
                  <p className="font-semibold text-ink">This is your place</p>
                  <p className="mt-1 text-sm">
                    {forThis.length ? `${forThis.length} request${forThis.length > 1 ? "s" : ""} so far.` : "No requests yet — we're spreading the word."}
                  </p>
                  <Link href="/club/matches" className="btn-ghost mt-4 w-full">See requests</Link>
                </>
              ) : existing ? (
                <>
                  <p className="font-semibold text-ink">Request sent ✨</p>
                  <p className="mt-1 text-sm">We&apos;re matchmaking — follow along in your matches.</p>
                  <Link href={`/club/matches/${existing.id}`} className="btn-wine mt-4 w-full">View request</Link>
                </>
              ) : (
                <RequestForm listingId={listing.id} hostFirstName={firstName(host.name)} nightlyRate={listing.nightlyRate} availableFrom={listing.availableFrom} availableTo={listing.availableTo} />
              )}
            </div>
          </div>
          <p className="mt-4 px-3 text-center text-xs leading-relaxed text-mute">
            No payment yet. We introduce you first — you only sign and pay once you and the host are both happy.
          </p>
        </aside>
      </div>
    </div>
  );
}
