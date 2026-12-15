import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { KikiMath } from "@/components/kiki-math";
import { ListingCard } from "@/components/listing-card";
import { getListings, getReviews } from "@/lib/db";
import { FLAGS, firstName, gbp } from "@/lib/format";
import { CLUB_STATS, FAQ, INSTAGRAM } from "@/lib/site";

const u = (id: string, w = 1600) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

const stay = [
  ["Browse the listings", "Rooms and whole homes in the best areas of London, from around £30 a night."],
  ["Request to stay", "Send a request and we'll matchmake you with the host."],
  ["Match confirmed", "Once you're both happy, sign the agreement and pay the deposit and rent. Done!"],
];
const host = [
  ["Add your place", "We'll help you set the price and find great guests. You always get the final say."],
  ["Match confirmed", "You and your guest sign our sublet agreement and they pay us, so you're protected."],
  ["Get paid!", "We send you the money shortly after move-in — no matter what, thanks to the Kiki guarantee."],
];
const guarantee = [
  ["No strangers", "Everyone in the club has been vouched for by a friend or by our team."],
  ["Sublet agreement provided", "Host and guest both sign our agreement, so you're both covered."],
  ["Deposit & rent upfront", "Guests pay to lock in their stay; hosts get paid just after move-in."],
  ["We cover the rest", "In the rare case something goes wrong, we'll sort it — and cover the costs."],
];

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="relative -mt-[68px] flex min-h-[max(640px,100svh)] items-center justify-center overflow-hidden pt-[68px] pb-28 text-center text-white">
        <Image src={u("1526129318478-62ed807ebdf9", 2000)} alt="" fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/35 to-black/60" />
        <div className="relative px-6">
          <span className="rise inline-block rounded-full bg-white/20 px-4 py-1.5 text-sm font-medium backdrop-blur">🇬🇧 London&apos;s invite-only sublet club</span>
          <h1 className="rise mt-5 font-display text-6xl font-extrabold sm:text-7xl" style={{ animationDelay: "60ms" }}>Join the club</h1>
          <div className="rise mt-8 flex flex-wrap justify-center gap-3" style={{ animationDelay: "120ms" }}>
            <Link href="/join#code" className="btn-white px-6 py-3">I have an invite code</Link>
            <Link href="/join" className="btn-glass px-6 py-3">How do I get in?</Link>
          </div>
        </div>
        <dl className="absolute inset-x-0 bottom-8 mx-auto flex max-w-xl justify-around px-6">
          {CLUB_STATS.map((s) => (
            <div key={s.label}>
              <dt className="font-display text-3xl font-black text-butter">{s.value}</dt>
              <dd className="text-sm text-white/80">{s.label}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* New homes */}
      <section className="bg-white">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <div className="flex items-end justify-between gap-4">
            <h2 className="display text-4xl sm:text-[44px]">New Kiki homes</h2>
            <Link href="/club" className="hidden text-sm font-semibold text-wine hover:underline sm:block">See all →</Link>
          </div>
          <Suspense fallback={<CardsSkeleton />}>
            <NewHomes />
          </Suspense>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="display text-4xl sm:text-[44px]">Here&apos;s how Kiki works</h2>
          <p className="mt-5 text-lg leading-relaxed text-wine/90">
            We&apos;re a community of Kiwis and Aussies in our 20s &amp; 30s sharing our London homes when we travel. Host
            while you&apos;re away and earn some extra £££ — or if you&apos;ve just moved over, stay in a real home while you
            find your long-term place.
          </p>
        </div>
        <div className="mt-14 grid gap-6 md:grid-cols-2">
          <HowCard tag="Stay" title="Live in a real London home" img={u("1511632765486-a01980e01a18", 1200)} steps={stay} tone="bg-sky" cta={["Find a place", "/club"]} />
          <HowCard tag="Host" title="Earn £££ while you travel" img={u("1469854523086-cc02fe5d8800", 1200)} steps={host} tone="bg-olive" cta={["List my home", "/club/host"]} />
        </div>
      </section>

      {/* Kiki math */}
      <section className="relative overflow-hidden bg-wine">
        <Swirl className="-right-24 -top-20 h-96 w-96" />
        <Swirl className="-bottom-40 -left-32 h-[28rem] w-[28rem] rotate-180" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-6 py-24 md:grid-cols-2">
          <div className="text-white">
            <p className="text-sm font-medium text-white/70">We love to talk about</p>
            <h2 className="mt-2 font-display text-5xl font-extrabold sm:text-6xl">Kiki math</h2>
            <p className="mt-5 max-w-sm text-lg text-white/85">
              Members earn about {gbp(2500)} a year on average just by subletting while they travel.
            </p>
          </div>
          <KikiMath />
        </div>
      </section>

      {/* Guarantee */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <div className="mx-auto max-w-xl text-center">
          <h2 className="display text-4xl sm:text-[44px]">The Kiki guarantee</h2>
          <p className="mt-4 text-lg">Our team is here to answer questions and support you every step of the way.</p>
        </div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {guarantee.map(([t, d], i) => (
            <div key={t} className="rounded-3xl bg-lilac p-6">
              <span className="text-2xl">{["🤝", "📝", "💷", "🛟"][i]}</span>
              <h3 className="mt-4 text-lg font-semibold text-wine">{t}</h3>
              <p className="mt-2 text-[15px] leading-relaxed">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Community */}
      <section className="bg-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-24 md:grid-cols-[1fr_1.1fr]">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[32px]">
            <Image src={u("1529156069898-49953e39b3ac", 1200)} alt="Kiki members hanging out" fill sizes="50vw" className="object-cover" />
          </div>
          <div>
            <h2 className="display text-4xl sm:text-[44px]">More than a marketplace</h2>
            <p className="mt-5 text-lg leading-relaxed">
              Kiki feels like one big friend group, not a bunch of strangers. Rooftop parties, group pilates, picnics in the
              park — and we build Kiki in public with the whole community.
            </p>
            <a href={INSTAGRAM.url} target="_blank" rel="noreferrer" className="btn-wine mt-8">Follow {INSTAGRAM.handle}</a>
          </div>
        </div>
      </section>

      {/* Reviews */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <div className="text-center">
          <h2 className="display text-4xl sm:text-[44px]">What the community says</h2>
          <p className="mt-4 text-lg">Straight from the Kiki guest book, written by hosts and guests after every stay.</p>
        </div>
        <Suspense fallback={<CardsSkeleton n={3} />}>
          <Reviews />
        </Suspense>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-24 bg-white">
        <div className="mx-auto max-w-3xl px-6 py-24">
          <p className="text-center text-sm font-semibold tracking-wide text-wine-soft uppercase">Questions?</p>
          <h2 className="display mt-2 text-center text-4xl sm:text-[44px]">We&apos;ve got answers</h2>
          <div className="mt-10 divide-y divide-line">
            {FAQ.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg font-semibold text-ink">
                  {f.q}
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-paper text-wine transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-2xl leading-relaxed">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-6 pt-24 text-center">
        <h2 className="display text-4xl sm:text-5xl">Got an invite? Come on in.</h2>
        <p className="mt-4 text-lg">Join thousands of Kikiers swapping rent for adventures.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/join#code" className="btn-wine px-6 py-3">I have an invite code</Link>
          <Link href="/join" className="btn-ghost px-6 py-3">How do I get in?</Link>
        </div>
      </section>
    </>
  );
}

function HowCard({ tag, title, img, steps, tone, cta }: { tag: string; title: string; img: string; steps: string[][]; tone: string; cta: [string, string] }) {
  return (
    <div className="card flex flex-col overflow-hidden">
      <div className="relative h-56">
        <Image src={img} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
        <span className="absolute top-4 left-4 rounded-full bg-white px-3 py-1 text-sm font-semibold text-ink">{tag}</span>
      </div>
      <div className="flex flex-1 flex-col p-7">
        <h3 className="text-2xl font-bold text-wine">{title}</h3>
        <ol className="mt-6 flex-1 space-y-5">
          {steps.map(([t, d], i) => (
            <li key={t} className="flex gap-4">
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${tone} text-sm font-bold text-wine`}>{i + 1}</span>
              <div>
                <p className="font-semibold text-wine">{t}</p>
                <p className="text-[15px] leading-relaxed">{d}</p>
              </div>
            </li>
          ))}
        </ol>
        <Link href={cta[1]} className="btn-wine mt-8 self-start">{cta[0]}</Link>
      </div>
    </div>
  );
}

function Swirl({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={`pointer-events-none absolute text-wine-soft/40 ${className}`} aria-hidden>
      <path fill="none" stroke="currentColor" strokeWidth="26" strokeLinecap="round" d="M40 110c0-40 30-70 62-70s58 26 58 56-24 50-52 50c-20 0-34-14-34-32s14-28 30-28" />
    </svg>
  );
}

function CardsSkeleton({ n = 4 }: { n?: number }) {
  return (
    <div className={`mt-10 grid gap-6 sm:grid-cols-2 ${n === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
      {Array.from({ length: n }).map((_, i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-3xl bg-line" />)}
    </div>
  );
}

async function NewHomes() {
  await connection();
  const listings = (await getListings()).slice(0, 4);
  return (
    <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {listings.map((l) => <ListingCard key={l.id} listing={l} locked />)}
    </div>
  );
}

async function Reviews() {
  await connection();
  const reviews = (await getReviews()).slice(0, 3);
  return (
    <div className="mt-12 grid gap-5 md:grid-cols-3">
      {reviews.map((r) => (
        <figure key={r.id} className="card flex flex-col p-7">
          <span className={`self-start rounded-full px-3 py-1 text-xs font-semibold text-wine ${r.authorRole === "guest" ? "bg-sky" : "bg-olive"}`}>
            {r.authorRole === "guest" ? "Guest" : "Host"}
          </span>
          <blockquote className="mt-4 flex-1 text-[15px] leading-relaxed">&ldquo;{r.body}&rdquo;</blockquote>
          <figcaption className="mt-6 flex items-center gap-3">
            <Avatar name={r.author.name} size={40} />
            <div>
              <p className="font-semibold text-ink">{firstName(r.author.name)} {FLAGS[r.author.from]}</p>
              <p className="text-xs text-mute">
                {r.authorRole === "guest" ? `stayed ${r.nights} nights in ${r.area}` : `hosted ${firstName(r.subject.name)} for ${r.nights} nights`}
              </p>
            </div>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
