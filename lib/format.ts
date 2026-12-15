import { AREA_COORDS } from "./geo";
import type { Country } from "./types";

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const shortFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const monthFmt = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

export const gbp = (n: number) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 }).format(n);

export const fmtDate = (iso: string) => dateFmt.format(new Date(iso));
export const fmtShort = (iso: string) => shortFmt.format(new Date(iso));
export const fmtMonth = (ym: string) => monthFmt.format(new Date(`${ym}-01`));
export const fmtRange = (a: string, b: string) => `${fmtShort(a)} – ${fmtShort(b)}`;

export const initials = (name: string) =>
  name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
export const firstName = (name: string) => name.split(" ")[0];

export const FLAGS: Record<Country, string> = {
  AU: "🇦🇺", NZ: "🇳🇿", GB: "🇬🇧", IE: "🇮🇪", ZA: "🇿🇦", CA: "🇨🇦", US: "🇺🇸", OTHER: "🌍",
};
export const COUNTRIES: { code: Country; label: string }[] = [
  { code: "AU", label: "Australia" },
  { code: "NZ", label: "New Zealand" },
  { code: "GB", label: "United Kingdom" },
  { code: "IE", label: "Ireland" },
  { code: "ZA", label: "South Africa" },
  { code: "CA", label: "Canada" },
  { code: "US", label: "United States" },
  { code: "OTHER", label: "Somewhere else" },
];

export const LONDON_AREAS = Object.keys(AREA_COORDS).sort();

export const nightsBetween = (start: string, end: string) =>
  Math.max(0, Math.round((new Date(end).getTime() - new Date(start).getTime()) / 86_400_000));

/** Postgres timestamps come back as "2026-12-14 10:05:00.123+00"; make them ISO so every browser parses them. */
export const parseTs = (s: string) => new Date(s.replace(" ", "T").replace(/([+-]\d\d)$/, "$1:00"));

const timeFmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });
const dayFmt = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "Europe/London" });
export const fmtTime = (s: string) => timeFmt.format(parseTs(s));
export const fmtDay = (s: string) => dayFmt.format(parseTs(s));
