import type { Metadata } from "next";
import { Suspense } from "react";
import { trustHint } from "@/components/trust";
import { affinity, neighbours } from "@/lib/affinity";
import { getListings, getTrustGraph } from "@/lib/db";
import { FLAGS, firstName } from "@/lib/format";
import { AREA_COORDS } from "@/lib/geo";
import { requireMember } from "@/lib/session";
import { MapExplorer, type MapFriend, type MapListing } from "./map-explorer";

export const metadata: Metadata = { title: "Map" };

export default function MapPage() {
  return (
    <Suspense fallback={<div className="h-[calc(100vh-68px)] animate-pulse bg-sky/40" />}>
      <MapData />
    </Suspense>
  );
}

async function MapData() {
  const viewer = await requireMember();
  const [listings, g] = await Promise.all([getListings(), getTrustGraph()]);

  const items: MapListing[] = listings.map((l) => {
    const host = g.members.get(l.hostId);
    const a = host && l.hostId !== viewer.id ? affinity(g, viewer, host) : null;
    return {
      id: l.id,
      title: l.title,
      type: l.type,
      area: l.area,
      lat: l.lat,
      lng: l.lng,
      nightlyRate: l.nightlyRate,
      availableFrom: l.availableFrom,
      availableTo: l.availableTo,
      photo: l.photos[0],
      host: firstName(l.host.name),
      flag: FLAGS[l.host.from],
      hint: a ? trustHint(a) : null,
      inCircle: !!a && (!!a.known || a.mutualIds.length > 0),
      score: a?.score ?? 0,
      mine: l.hostId === viewer.id,
    };
  });

  // Where your people live (area level only, never addresses).
  const friends: MapFriend[] = neighbours(g, viewer.id)
    .map((id) => g.members.get(id)!)
    .filter((m) => AREA_COORDS[m.area])
    .map((m, i) => {
      const [lat, lng] = AREA_COORDS[m.area];
      // Fixed offsets so friends don't stack on each other or on the price pins.
      const angle = i * 2.4 + 0.8;
      return { id: m.id, name: m.name, first: firstName(m.name), area: m.area, lat: lat + Math.sin(angle) * 0.007, lng: lng + Math.cos(angle) * 0.011 };
    });

  return <MapExplorer listings={items} friends={friends} />;
}
