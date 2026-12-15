import Image from "next/image";
import Link from "next/link";
import type { ListingWithHost } from "@/lib/db";
import { FLAGS, firstName, fmtShort, gbp } from "@/lib/format";

export function ListingCard({ listing, locked = false, priority = false, mine = false, hint }: { listing: ListingWithHost; locked?: boolean; priority?: boolean; mine?: boolean; hint?: string | null }) {
  const name = firstName(listing.host.name);
  const body = (
    <>
      <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-line">
        <Image
          src={listing.photos[0]}
          alt={listing.title}
          fill
          priority={priority}
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
        {locked && (
          <span className="absolute bottom-3 left-3 flex h-10 w-10 items-center justify-center rounded-xl bg-white/30 text-white backdrop-blur-md" aria-label="Members only">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><rect x="4" y="11" width="16" height="10" rx="2.5" /><path d="M8 11V8a4 4 0 1 1 8 0v3" /></svg>
          </span>
        )}
        {mine && <span className="absolute top-3 left-3 rounded-full bg-white px-3 py-1 text-xs font-semibold text-wine">Your place</span>}
        {hint && !mine && <span className="absolute bottom-3 left-3 max-w-[85%] truncate rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-wine shadow-sm backdrop-blur">{hint}</span>}
        <span className="absolute top-3 right-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-wine capitalize backdrop-blur">
          {listing.type === "room" ? "Room" : "Whole home"}
        </span>
      </div>
      <div className="mt-3 px-1">
        <h3 className="text-lg font-semibold text-ink">
          <span className={locked ? "select-none blur-[6px]" : ""}>{name}</span> {listing.type} {FLAGS[listing.host.from]}
        </h3>
        <p className="text-sm text-mute">{listing.area}, London</p>
        <p className="mt-1 text-sm font-semibold text-ink">
          {fmtShort(listing.availableFrom)} – {fmtShort(listing.availableTo)} · {gbp(listing.nightlyRate)}/night
        </p>
      </div>
    </>
  );

  if (locked) return <Link href="/join" className="group block">{body}</Link>;
  return <Link href={`/club/listings/${listing.id}`} className="group block">{body}</Link>;
}
