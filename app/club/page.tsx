import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ListingCard } from "@/components/listing-card";
import { trustHint } from "@/components/trust";
import { affinity } from "@/lib/affinity";
import { getListings, getTrustGraph } from "@/lib/db";
import { firstName, fmtMonth } from "@/lib/format";
import { requireMember } from "@/lib/session";
import type { ListingType } from "@/lib/types";

export const metadata: Metadata = { title: "Find a place" };

export default function ClubPage(props: PageProps<"/club">) {
  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <Suspense fallback={<GridSkeleton />}>
        <Club searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

function monthsBetween(from: string, to: string) {
  const out: string[] = [];
  const d = new Date(`${from.slice(0, 7)}-01T00:00:00Z`);
  while (d.toISOString().slice(0, 7) <= to.slice(0, 7)) {
    out.push(d.toISOString().slice(0, 7));
    d.setUTCMonth(d.getUTCMonth() + 1);
  }
  return out;
}

async function Club({ searchParams }: { searchParams: PageProps<"/club">["searchParams"] }) {
  const viewer = await requireMember();
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const type = one("type") as ListingType | undefined;
  const area = one("area");
  const month = one("month");
  const sort = one("sort") === "new" ? "new" : "you";
  const welcome = one("welcome") === "1";

  const [all, filtered, g] = await Promise.all([getListings(), getListings({ type, area, month }), getTrustGraph()]);
  const scored = filtered.map((l) => {
    const host = g.members.get(l.hostId);
    const a = host && l.hostId !== viewer.id ? affinity(g, viewer, host) : null;
    return { l, score: a?.score ?? -1, hint: a ? trustHint(a) : null };
  });
  if (sort === "you") scored.sort((x, y) => y.score - x.score);
  const listings = scored;
  const areas = [...new Set(all.map((l) => l.area))].sort();
  const months = all.length
    ? monthsBetween(
        all.reduce((a, l) => (l.availableFrom < a ? l.availableFrom : a), all[0].availableFrom),
        all.reduce((a, l) => (l.availableTo > a ? l.availableTo : a), all[0].availableTo),
      )
    : [];

  const href = (next: Partial<Record<"type" | "area" | "month" | "sort", string | undefined>>) => {
    const merged = { type, area, month, sort: sort === "new" ? "new" : undefined, ...next };
    const p = new URLSearchParams();
    Object.entries(merged).forEach(([k, v]) => v && p.set(k, v));
    const s = p.toString();
    return s ? `/club?${s}` : "/club";
  };

  return (
    <>
      {welcome && (
        <div className="rise mb-8 flex items-center gap-4 rounded-3xl bg-olive px-6 py-5 text-wine">
          <span className="text-3xl">🎉</span>
          <div>
            <p className="font-display text-xl font-extrabold">Welcome to the club, {firstName(viewer.name)}!</p>
            <p className="text-sm">Have a browse, list your place, or grab your own invite code to bring a friend.</p>
          </div>
        </div>
      )}

      <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div>
          <p className="eyebrow">Hey {firstName(viewer.name)} 👋</p>
          <h1 className="display mt-1 text-5xl">Find a place in London</h1>
        </div>
        <div className="flex gap-2 self-start md:self-auto">
          <Link href="/club/map" className="btn-wine">🗺️ Map view</Link>
          {viewer.role !== "staff" && <Link href="/club/host" className="btn-ghost">+ List my home</Link>}
        </div>
      </div>

      <div className="mt-8 space-y-4">
        <div className="inline-flex rounded-full bg-white p-1 shadow-sm">
          {([[undefined, "Everything"], ["room", "Rooms"], ["home", "Whole homes"]] as const).map(([t, label]) => (
            <Link key={label} href={href({ type: t })} scroll={false} className={`rounded-full px-4 py-2 text-sm font-semibold transition ${type === t ? "bg-wine text-white" : "text-ink-2 hover:text-wine"}`}>
              {label}
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Chip href={href({ area: undefined })} active={!area}>All areas</Chip>
          {areas.map((a) => <Chip key={a} href={href({ area: a })} active={area === a}>{a}</Chip>)}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-sm font-medium text-mute">Moving in</span>
          <Chip href={href({ month: undefined })} active={!month}>Anytime</Chip>
          {months.map((m) => (
            <Chip key={m} href={href({ month: m })} active={month === m}>{fmtMonth(m).replace(/ 20(\d\d)/, " ’$1")}</Chip>
          ))}
        </div>
      </div>

      <div className="mt-8 flex items-center justify-between gap-4">
        <p className="text-sm text-mute">{listings.length} {listings.length === 1 ? "place" : "places"} available</p>
        <div className="flex items-center gap-1 text-sm">
          <span className="mr-1 text-mute">Sort</span>
          <Chip href={href({ sort: undefined })} active={sort === "you"}>Best for you</Chip>
          <Chip href={href({ sort: "new" })} active={sort === "new"}>Newest</Chip>
        </div>
      </div>

      {listings.length ? (
        <div className="mt-4 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {listings.map(({ l, hint }, i) => (
            <div key={l.id} className="rise" style={{ animationDelay: `${i * 40}ms` }}>
              <ListingCard listing={l} priority={i < 4} mine={l.hostId === viewer.id} hint={hint} />
            </div>
          ))}
        </div>
      ) : (
        <div className="card mt-6 p-14 text-center">
          <p className="display text-3xl">Nothing here just yet</p>
          <p className="mt-2">New places get added every week — try another month or area.</p>
          <Link href="/club" className="btn-ghost mt-6">Clear filters</Link>
        </div>
      )}
    </>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} scroll={false} className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${active ? "bg-wine text-white" : "bg-white text-ink-2 shadow-sm hover:text-wine"}`}>
      {children}
    </Link>
  );
}

function GridSkeleton() {
  return (
    <div className="grid gap-6 pt-48 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-3xl bg-line" />)}
    </div>
  );
}
