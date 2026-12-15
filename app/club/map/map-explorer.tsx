"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { Map as MLMap, Marker as MLMarker, StyleSpecification } from "maplibre-gl";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { fmtShort, gbp, initials } from "@/lib/format";

export type MapListing = {
  id: string;
  title: string;
  type: "room" | "home";
  area: string;
  lat: number;
  lng: number;
  nightlyRate: number;
  availableFrom: string;
  availableTo: string;
  photo: string;
  host: string;
  flag: string;
  hint: string | null;
  inCircle: boolean;
  score: number;
  mine: boolean;
};
export type MapFriend = { id: string; name: string; first: string; area: string; lat: number; lng: number };

/** Free vector tiles from OpenFreeMap (OpenStreetMap data), no API key needed. Swap for MapTiler/Mapbox if Kiki prefers. */
const STYLE_URL = "https://tiles.openfreemap.org/styles/positron";

/** Repaint the base map in Kiki's palette so it feels like part of the product, not a stock map. */
async function kikiStyle(): Promise<StyleSpecification | string> {
  try {
    const style = (await (await fetch(STYLE_URL)).json()) as StyleSpecification;
    for (const layer of style.layers) {
      const id = layer.id;
      const paint = ((layer as { paint?: Record<string, unknown> }).paint ??= {});
      if (layer.type === "background") paint["background-color"] = "#f9f8f6";
      else if (id === "water") paint["fill-color"] = "#cfe0f3";
      else if (id === "waterway") paint["line-color"] = "#cfe0f3";
      else if (id === "park" || id === "landcover_wood") Object.assign(paint, { "fill-color": "#e3e8c8", "fill-opacity": 0.9 });
      else if (id === "landuse_residential") paint["fill-color"] = "#f4f1ed";
      else if (id === "building") paint["fill-color"] = "#efe9e3";
      else if (id.startsWith("highway") && layer.type === "line") paint["line-color"] = id.includes("casing") ? "#ece5df" : "#ffffff";
      else if (id.startsWith("railway") && layer.type === "line") paint["line-color"] = "#e3d9d2";
      else if (layer.type === "symbol") {
        paint["text-color"] = id.startsWith("water") ? "#7b97b8" : "#8a7a7e";
        paint["text-halo-color"] = "#f9f8f6";
      }
    }
    return style;
  } catch {
    return STYLE_URL;
  }
}

export function MapExplorer({ listings, friends }: { listings: MapListing[]; friends: MapFriend[] }) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MLMap | null>(null);
  const markers = useRef(new Map<string, { marker: MLMarker; el: HTMLButtonElement }>());
  const friendMarkers = useRef<MLMarker[]>([]);
  const cardRefs = useRef(new Map<string, HTMLElement>());

  const [type, setType] = useState<"all" | "room" | "home">("all");
  const [circleOnly, setCircleOnly] = useState(false);
  const [showFriends, setShowFriends] = useState(true);
  const [followMap, setFollowMap] = useState(true);
  const [bounds, setBounds] = useState<[number, number, number, number] | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const filtered = useMemo(
    () => listings.filter((l) => (type === "all" || l.type === type) && (!circleOnly || l.inCircle)).sort((a, b) => b.score - a.score),
    [listings, type, circleOnly],
  );
  const visible = useMemo(
    () => (followMap && bounds ? filtered.filter((l) => l.lng >= bounds[0] && l.lat >= bounds[1] && l.lng <= bounds[2] && l.lat <= bounds[3]) : filtered),
    [filtered, bounds, followMap],
  );
  const selectedListing = listings.find((l) => l.id === selected) ?? null;

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    const pins = markers.current;
    (async () => {
      const [{ Map, Marker, NavigationControl, AttributionControl, LngLatBounds, setWorkerUrl }, style] = await Promise.all([import("maplibre-gl"), kikiStyle()]);
      if (cancelled || !container.current) return;
      setWorkerUrl("/maplibre/maplibre-gl-worker.mjs"); // copied there by scripts/copy-map-worker.mjs
      const m = new Map({ container: container.current, style, center: [-0.11, 51.505], zoom: 11.2, attributionControl: false, dragRotate: false, pitchWithRotate: false });
      m.addControl(new NavigationControl({ showCompass: false }), "top-right");
      m.addControl(new AttributionControl({ compact: true }), "bottom-right");
      m.touchZoomRotate.disableRotation();
      map.current = m;
      m.on("error", (e) => console.error("[kiki map]", e.error?.message ?? e));
      if (process.env.NODE_ENV === "development") (window as unknown as { __kikiMap?: MLMap }).__kikiMap = m;

      // Friends first so price pins always sit on top of them.
      for (const f of friends) {
        const el = document.createElement("a");
        el.href = `/club/members/${f.id}`;
        el.className = "kiki-friend";
        el.title = `${f.first} lives in ${f.area}`;
        el.innerHTML = `<span>${initials(f.name)}</span><em>${f.first}</em>`;
        friendMarkers.current.push(new Marker({ element: el, anchor: "center" }).setLngLat([f.lng, f.lat]).addTo(m));
      }

      for (const l of listings) {
        const el = document.createElement("button");
        el.type = "button";
        el.className = "kiki-pin";
        el.dataset.circle = String(l.inCircle);
        el.dataset.mine = String(l.mine);
        el.setAttribute("aria-label", `${l.title}, ${gbp(l.nightlyRate)} a night`);
        el.innerHTML = `${l.inCircle ? '<span class="kiki-pin-dot"></span>' : ""}${gbp(l.nightlyRate)}`;
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          setSelected(l.id);
        });
        el.addEventListener("mouseenter", () => setHovered(l.id));
        el.addEventListener("mouseleave", () => setHovered(null));
        const marker = new Marker({ element: el, anchor: "bottom" }).setLngLat([l.lng, l.lat]).addTo(m);
        markers.current.set(l.id, { marker, el });
      }

      const update = () => {
        const b = m.getBounds();
        setBounds([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]);
      };
      m.on("moveend", update);
      m.on("click", () => setSelected(null));
      m.once("load", () => {
        if (listings.length) {
          const b = new LngLatBounds();
          listings.forEach((l) => b.extend([l.lng, l.lat]));
          m.fitBounds(b, { padding: { top: 70, bottom: 70, left: 60, right: 60 }, duration: 0, maxZoom: 13.5 });
        }
        update();
        setReady(true);
      });
    })();
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
      pins.clear();
      friendMarkers.current = [];
    };
  }, [listings, friends]);

  // Reflect filters, hover and selection on the pins.
  useEffect(() => {
    const shown = new Set(filtered.map((l) => l.id));
    for (const [id, { el }] of markers.current) {
      el.style.setProperty("display", shown.has(id) ? "" : "none");
      el.setAttribute("data-state", id === selected ? "selected" : id === hovered ? "hover" : "");
      el.style.setProperty("z-index", id === selected ? "3" : id === hovered ? "2" : "");
    }
  }, [filtered, hovered, selected, ready]);

  useEffect(() => {
    for (const fm of friendMarkers.current) fm.getElement().style.setProperty("display", showFriends ? "" : "none");
  }, [showFriends, ready]);

  // Selecting a pin scrolls its card into view.
  useEffect(() => {
    if (selected) cardRefs.current.get(selected)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selected]);

  const flyTo = (l: MapListing) => {
    setSelected(l.id);
    map.current?.flyTo({ center: [l.lng, l.lat], zoom: Math.max(map.current.getZoom(), 13.5), speed: 1.4 });
  };

  return (
    <div className="grid h-[calc(100vh-68px)] grid-rows-[minmax(0,1fr)] lg:grid-cols-[440px_1fr]">
      <aside className="flex min-h-0 flex-col border-r border-line bg-paper">
        <div className="space-y-3 border-b border-line px-5 pt-5 pb-4">
          <div className="flex items-center justify-between">
            <h1 className="display text-3xl">Kiki map</h1>
            <Link href="/club" className="text-sm font-semibold text-wine hover:underline">Grid view</Link>
          </div>
          <div className="inline-flex rounded-full bg-white p-1 shadow-sm">
            {([["all", "Everything"], ["room", "Rooms"], ["home", "Whole homes"]] as const).map(([t, label]) => (
              <button key={t} type="button" onClick={() => setType(t)} className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${type === t ? "bg-wine text-white" : "text-ink-2 hover:text-wine"}`}>
                {label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            <Toggle on={circleOnly} onClick={() => setCircleOnly((v) => !v)}>🤝 Hosts in my circle</Toggle>
            <Toggle on={showFriends} onClick={() => setShowFriends((v) => !v)}>👋 Where my people live</Toggle>
            <Toggle on={followMap} onClick={() => setFollowMap((v) => !v)}>Search as I move the map</Toggle>
          </div>
        </div>

        <p className="px-5 pt-4 text-sm text-mute">
          {visible.length} {visible.length === 1 ? "place" : "places"} {followMap ? "in this part of London" : "in London"}
        </p>
        <ul className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pt-3 pb-6">
          {visible.map((l) => (
            <li key={l.id} ref={(el) => void (el ? cardRefs.current.set(l.id, el) : cardRefs.current.delete(l.id))}>
              <button
                type="button"
                onMouseEnter={() => setHovered(l.id)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => flyTo(l)}
                className={`flex w-full gap-3 rounded-3xl bg-white p-2.5 pr-4 text-left transition ${selected === l.id ? "ring-2 ring-wine" : hovered === l.id ? "shadow-lg" : "shadow-sm"}`}
              >
                <span className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-line">
                  <Image src={l.photo} alt="" fill sizes="96px" className="object-cover" />
                </span>
                <span className="min-w-0 flex-1 py-0.5">
                  <span className="block truncate font-semibold text-ink">{l.host}&apos;s {l.type} {l.flag}</span>
                  <span className="block truncate text-sm text-mute">{l.area} · {l.title}</span>
                  <span className="mt-1 block text-sm font-semibold text-ink">{fmtShort(l.availableFrom)} – {fmtShort(l.availableTo)} · {gbp(l.nightlyRate)}/night</span>
                  {l.mine ? (
                    <span className="mt-1.5 inline-block rounded-full bg-olive px-2.5 py-0.5 text-xs font-semibold text-wine">Your place</span>
                  ) : (
                    l.hint && <span className="mt-1.5 inline-block max-w-full truncate rounded-full bg-lilac px-2.5 py-0.5 text-xs font-semibold text-wine">{l.hint}</span>
                  )}
                </span>
              </button>
            </li>
          ))}
          {visible.length === 0 && (
            <li className="rounded-3xl bg-white p-8 text-center text-sm text-mute">
              Nothing in this patch of London yet. Zoom out or drag the map.
            </li>
          )}
        </ul>
      </aside>

      <div className="relative h-full min-h-[420px]">
        {/* maplibre's CSS makes the container position:relative, so size it explicitly rather than with inset-0. */}
        <div ref={container} className="h-full w-full" />
        {!ready && <div className="absolute inset-0 animate-pulse bg-sky/40" />}

        <div className="pointer-events-none absolute top-4 left-4 flex flex-col gap-2">
          <span className="pointer-events-auto rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-wine shadow-sm backdrop-blur">
            <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-butter align-middle ring-2 ring-wine" />
            Host is in your circle
          </span>
          {showFriends && friends.length > 0 && (
            <span className="pointer-events-auto rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-wine shadow-sm backdrop-blur">👋 Your people, by neighbourhood</span>
          )}
        </div>

        {selectedListing && (
          <div className="rise absolute right-4 bottom-8 left-4 mx-auto max-w-md">
            <div className="card flex overflow-hidden">
              <span className="relative w-36 shrink-0 bg-line">
                <Image src={selectedListing.photo} alt="" fill sizes="144px" className="object-cover" />
              </span>
              <div className="min-w-0 flex-1 p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="truncate font-semibold text-ink">{selectedListing.host}&apos;s {selectedListing.type} {selectedListing.flag}</p>
                  <button type="button" onClick={() => setSelected(null)} className="-mt-1 text-lg leading-none text-mute hover:text-wine" aria-label="Close">×</button>
                </div>
                <p className="truncate text-sm text-mute">{selectedListing.title}</p>
                <p className="mt-1 text-sm font-semibold text-ink">{gbp(selectedListing.nightlyRate)}/night · {fmtShort(selectedListing.availableFrom)} – {fmtShort(selectedListing.availableTo)}</p>
                {selectedListing.hint && <p className="mt-1 truncate text-xs font-semibold text-wine">{selectedListing.hint}</p>}
                <Link href={`/club/listings/${selectedListing.id}`} className="btn-wine mt-3 !py-2 !text-sm">View place</Link>
              </div>
            </div>
            <p className="mt-2 text-center text-[11px] font-medium text-ink-2/70">Pins show the street, not the door. Exact addresses are shared after you match.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} className={`rounded-full px-3 py-1.5 font-medium transition ${on ? "bg-wine text-white" : "bg-white text-ink-2 shadow-sm hover:text-wine"}`}>
      {children}
    </button>
  );
}
