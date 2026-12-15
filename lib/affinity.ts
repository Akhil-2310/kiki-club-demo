import { firstName } from "./format";
import type { Chapter, Connection, ConnectionKind, Country, Member, Review } from "./types";

/**
 * The trust layer: how two members know each other and what they have in common.
 *
 * Everything here is plain, deterministic code over profile + graph data, so it is easy to test
 * and explain. The mutual-friend note it writes is the hand-off point for an AI model later:
 * give the model the same `Affinity` facts and ask it to write the note in Kiki's voice.
 */

// ---- the graph ------------------------------------------------------------

export type EdgeKind = ConnectionKind | "vouch" | "stay";
export type Edge = { kind: EdgeKind; how: string };
type GuestbookEntry = Pick<Review, "id" | "authorId" | "subjectId" | "authorRole" | "area" | "body" | "highlights">;

export type TrustGraph = {
  members: Map<string, Member>;
  adj: Map<string, Map<string, Edge>>;
  guestbook: GuestbookEntry[];
};

const EDGE_STRENGTH: Record<EdgeKind, number> = { family: 4, flatmate: 4, friend: 3, uni: 3, teammate: 3, colleague: 2, stay: 2, vouch: 2 };

export function buildGraph(members: Member[], connections: Connection[], guestbook: GuestbookEntry[]): TrustGraph {
  const byId = new Map(members.map((m) => [m.id, m]));
  const adj = new Map<string, Map<string, Edge>>();
  const link = (a: string, b: string, e: Edge) => {
    if (a === b || !byId.has(a) || !byId.has(b)) return;
    for (const [x, y] of [[a, b], [b, a]]) {
      const row = adj.get(x) ?? new Map<string, Edge>();
      const prev = row.get(y);
      // Keep the strongest description of how two people know each other.
      if (!prev || EDGE_STRENGTH[e.kind] > EDGE_STRENGTH[prev.kind]) row.set(y, e);
      adj.set(x, row);
    }
  };

  for (const c of connections) link(c.aId, c.bId, { kind: c.kind, how: c.how });
  for (const m of members) {
    if (m.vouchedBy && m.vouchedBy !== "kiki") link(m.vouchedBy, m.id, { kind: "vouch", how: `${firstName(byId.get(m.vouchedBy)?.name ?? "")} vouched for ${firstName(m.name)}` });
  }
  for (const r of guestbook) {
    const host = r.authorRole === "host" ? r.authorId : r.subjectId;
    const guest = r.authorRole === "host" ? r.subjectId : r.authorId;
    link(host, guest, { kind: "stay", how: `${firstName(byId.get(guest)?.name ?? "")} stayed at ${firstName(byId.get(host)?.name ?? "")}'s in ${r.area}` });
  }
  return { members: byId, adj, guestbook };
}

export const neighbours = (g: TrustGraph, id: string) => [...(g.adj.get(id)?.keys() ?? [])];
export const edgeBetween = (g: TrustGraph, a: string, b: string) => g.adj.get(a)?.get(b);

/** Shortest chain of people from `from` to `to` (inclusive), up to `maxHops` hops. */
export function shortestPath(g: TrustGraph, from: string, to: string, maxHops = 4): string[] | null {
  if (from === to) return [from];
  const prev = new Map<string, string>([[from, from]]);
  let frontier = [from];
  for (let depth = 0; depth < maxHops && frontier.length; depth++) {
    const next: string[] = [];
    for (const id of frontier) {
      for (const n of neighbours(g, id)) {
        if (prev.has(n)) continue;
        prev.set(n, id);
        if (n === to) {
          const path = [to];
          while (path[0] !== from) path.unshift(prev.get(path[0])!);
          return path;
        }
        next.push(n);
      }
    }
    frontier = next;
  }
  return null;
}

/** Everyone within `hops` of a member, with their distance. */
export function circle(g: TrustGraph, id: string, hops = 2) {
  const dist = new Map<string, number>([[id, 0]]);
  let frontier = [id];
  for (let d = 1; d <= hops; d++) {
    const next: string[] = [];
    for (const x of frontier) {
      for (const n of neighbours(g, x)) {
        if (dist.has(n)) continue;
        dist.set(n, d);
        next.push(n);
      }
    }
    frontier = next;
  }
  dist.delete(id);
  return dist;
}

// ---- affinity -------------------------------------------------------------

export type ReasonKind = "known" | "origin" | "chapter" | "uni" | "spot" | "wishlist" | "interest" | "mutual" | "trust";
export type Reason = { kind: ReasonKind; icon: string; text: string; weight: number };
export type Anecdote = { authorId: string; subjectId: string; quote: string; relation: "about-them" | "about-their-friend" };

export type Affinity = {
  score: number;
  reasons: Reason[];
  mutualIds: string[];
  path: string[] | null;
  known?: Edge;
  anecdote?: Anecdote;
};

const DEMONYM: Partial<Record<Country, string>> = { NZ: "Kiwis", AU: "Aussies", IE: "Irish", GB: "Brits", ZA: "Saffas", CA: "Canadians", US: "Americans" };
const norm = (s: string) => s.trim().toLowerCase();
const city = (hometown: string) => hometown.split(",").pop()!.trim();
const shared = (a: string[], b: string[]) => a.filter((x) => b.some((y) => norm(x) === norm(y)));
const years = (a: number, b: number) => (a === b ? `in ${a}` : `between ${a} and ${b}`);
export const list = (items: string[]) => (items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);
/** Like `list`, but with a serial comma when the items have commas of their own. */
const listOx = (items: string[]) => (items.length > 1 && items.some((i) => i.includes(",")) ? `${items.slice(0, -1).join(", ")}, and ${items.at(-1)}` : list(items));
const firstSentence = (s: string) => (s.match(/^.*?[.!?](\s|$)/)?.[0] ?? s).trim();

function chapterOverlap(a: Chapter[], b: Chapter[]) {
  for (const x of a) {
    for (const y of b) {
      if (norm(x.place) !== norm(y.place)) continue;
      const from = Math.max(x.from, y.from);
      const to = Math.min(x.to, y.to);
      return { place: x.place, sameWhat: norm(x.what) === norm(y.what) ? x.what : null, from, to, overlaps: from <= to };
    }
  }
}

/** What `viewer` and `other` have in common, strongest first. */
export function affinity(g: TrustGraph, viewer: Member, other: Member): Affinity {
  const reasons: Reason[] = [];
  const them = firstName(other.name);
  const known = edgeBetween(g, viewer.id, other.id);
  if (known) reasons.push({ kind: "known", icon: "🫶", text: `You already know each other: ${known.how.charAt(0).toLowerCase()}${known.how.slice(1)}`, weight: 30 });

  // Where you're from
  if (viewer.hometown && other.hometown && norm(viewer.hometown) === norm(other.hometown)) {
    reasons.push({ kind: "origin", icon: "🏡", text: `You both grew up in ${other.hometown}`, weight: 25 });
  } else if (viewer.hometown && other.hometown && norm(city(viewer.hometown)) === norm(city(other.hometown))) {
    reasons.push({ kind: "origin", icon: "🏡", text: `You're both from ${city(other.hometown)}`, weight: 14 });
  } else if (viewer.from === other.from && DEMONYM[other.from]) {
    reasons.push({ kind: "origin", icon: "🌏", text: `You're both ${DEMONYM[other.from]} in London`, weight: 6 });
  }

  // Shared chapters of life
  const ch = chapterOverlap(viewer.chapters, other.chapters);
  if (ch?.overlaps) {
    reasons.push({ kind: "chapter", icon: "✈️", text: ch.sameWhat ? `You both ${ch.sameWhat} in ${ch.place} ${years(ch.from, ch.to)}` : `You were both in ${ch.place} ${years(ch.from, ch.to)}`, weight: 20 });
  } else if (ch) {
    reasons.push({ kind: "chapter", icon: "✈️", text: `You've both lived in ${ch.place}`, weight: 6 });
  }
  if (viewer.university && other.university && norm(viewer.university) === norm(other.university)) {
    reasons.push({ kind: "uni", icon: "🎓", text: `You both went to ${other.university}`, weight: 15 });
  }

  // Everyday life
  for (const s of shared(viewer.spots, other.spots)) reasons.push({ kind: "spot", icon: "📍", text: `You're both regulars at ${s}`, weight: 10 });
  for (const s of shared(other.spots, viewer.wishlist)) reasons.push({ kind: "wishlist", icon: "✨", text: `${them} goes to ${s}, which is on your list to try`, weight: 8 });
  const interests = shared(viewer.interests, other.interests);
  if (interests.length) reasons.push({ kind: "interest", icon: "💬", text: `You're both into ${list(interests.slice(0, 3))}`, weight: 4 * Math.min(interests.length, 3) });

  // Mutual friends
  const mine = new Set(neighbours(g, viewer.id));
  const mutualIds = neighbours(g, other.id).filter((id) => mine.has(id));
  if (mutualIds.length) {
    const names = mutualIds.slice(0, 3).map((id) => firstName(g.members.get(id)!.name));
    const more = mutualIds.length > 3 ? ` and ${mutualIds.length - 3} more` : "";
    reasons.push({ kind: "mutual", icon: "🤝", text: `${mutualIds.length} mutual friend${mutualIds.length > 1 ? "s" : ""}: ${list(names)}${more}`, weight: 12 * Math.min(mutualIds.length, 3) });
  }

  // A trust anecdote from the guest book
  const anecdote = findAnecdote(g, viewer, other, mine);
  if (anecdote) {
    const author = firstName(g.members.get(anecdote.authorId)!.name);
    const subject = firstName(g.members.get(anecdote.subjectId)!.name);
    const text =
      anecdote.relation === "about-them"
        ? `${author}${mine.has(anecdote.authorId) ? ", your friend," : ""} wrote in ${them}'s guest book: “${anecdote.quote}”`
        : `${author} once hosted ${them}'s friend ${subject}: “${anecdote.quote}”`;
    reasons.push({ kind: "trust", icon: "📖", text, weight: anecdote.relation === "about-them" ? (mine.has(anecdote.authorId) ? 15 : 8) : 10 });
  }

  reasons.sort((a, b) => b.weight - a.weight);
  const score = reasons.reduce((n, r) => n + r.weight, 0);
  return { score, reasons, mutualIds, path: shortestPath(g, viewer.id, other.id), known, anecdote };
}

function findAnecdote(g: TrustGraph, viewer: Member, other: Member, mine: Set<string>): Anecdote | undefined {
  const about = g.guestbook.filter((r) => r.subjectId === other.id && r.authorId !== viewer.id && r.authorId !== other.id);
  const byFriend = about.find((r) => mine.has(r.authorId));
  const pick = byFriend ?? about[0];
  if (pick) return { authorId: pick.authorId, subjectId: other.id, quote: firstSentence(pick.body), relation: "about-them" };

  // Someone you know hosted one of their friends.
  const theirs = new Set(neighbours(g, other.id));
  const friendOf = g.guestbook.find((r) => r.authorRole === "host" && mine.has(r.authorId) && r.authorId !== other.id && theirs.has(r.subjectId) && r.subjectId !== viewer.id);
  if (friendOf) return { authorId: friendOf.authorId, subjectId: friendOf.subjectId, quote: firstSentence(friendOf.body), relation: "about-their-friend" };
}

// ---- the mutual-friend note -------------------------------------------------

/** "You both…" fragments, without the subject, for stitching into one sentence. */
function bothFragment(r: Reason): string | null {
  // "grew up in Ponsonby, Auckland" → "grew up in Ponsonby" so the sentence doesn't drown in commas.
  const t = r.kind === "origin" ? r.text.replace(/^(You both grew up in [^,]+),.*$/, "$1") : r.text;
  if (t.startsWith("You both ")) return t.slice("You both ".length);
  if (t.startsWith("You're both ")) return `are ${t.slice("You're both ".length)}`;
  if (t.startsWith("You were both ")) return `were ${t.slice("You were both ".length)}`;
  if (t.startsWith("You've both ")) return `have ${t.slice("You've both ".length)}`;
  return null;
}

/**
 * Writes the message Kiki sends about the other person, the way a mutual friend would.
 * `opening` is the first line, e.g. "Emma wants to stay in your home!".
 */
export function mutualFriendNote(g: TrustGraph, viewer: Member, other: Member, a: Affinity, opening: string): string {
  const them = firstName(other.name);
  const parts: string[] = [];

  if (a.known) parts.push(`You already know ${them}: ${a.known.how.charAt(0).toLowerCase()}${a.known.how.slice(1)}.`);

  const both = a.reasons.filter((r) => ["origin", "chapter", "uni", "spot", "interest"].includes(r.kind)).map(bothFragment).filter((f): f is string => !!f).slice(0, 3);

  if (both.length) parts.push(`You both ${list(both)}.`);

  if (a.mutualIds.length) {
    const details = a.mutualIds.slice(0, 2).map((id) => {
      const m = g.members.get(id)!;
      const name = firstName(m.name);
      const wish = shared(m.spots, viewer.wishlist)[0];
      if (wish) return `${name}, who already goes to ${wish} (on your list to try)`;
      if (a.anecdote?.relation === "about-their-friend" && a.anecdote.authorId === id) {
        return `${name}, who once hosted ${them}'s friend ${firstName(g.members.get(a.anecdote.subjectId)!.name)} and wrote “${a.anecdote.quote}”`;
      }
      return name;
    });
    const more = a.mutualIds.length > 2 ? ` and ${a.mutualIds.length - 2} more` : "";
    parts.push(
      a.mutualIds.length === 1
        ? `You share a mutual friend: ${details[0]}${/[.!?”]$/.test(details[0]) ? "" : "."}`
        : `You share ${a.mutualIds.length} mutual friends, including ${listOx(details)}${more}${/[.!?”]$/.test(details.at(-1)!) && !more ? "" : "."}`,
    );
  } else if (!both.length && a.path && a.path.length > 2) {
    const via = a.path.slice(1, -1).map((id) => firstName(g.members.get(id)!.name));
    parts.push(`You're connected through ${list(via)}.`);
  }

  const usedAnecdoteInline = a.anecdote?.relation === "about-their-friend" && a.mutualIds.slice(0, 2).includes(a.anecdote.authorId);
  if (a.anecdote && !usedAnecdoteInline) {
    const author = firstName(g.members.get(a.anecdote.authorId)!.name);
    parts.push(
      a.anecdote.relation === "about-them"
        ? `${author} hosted ${them} before and wrote: “${a.anecdote.quote}”`
        : `${author} once hosted ${them}'s friend ${firstName(g.members.get(a.anecdote.subjectId)!.name)}: “${a.anecdote.quote}”`,
    );
  }

  if (parts.length === 0) {
    const voucher = other.vouchedBy === "kiki" ? "the Kiki team" : other.vouchedBy ? firstName(g.members.get(other.vouchedBy)?.name ?? "a member") : null;
    parts.push(`You don't share friends yet, but nobody here is a stranger${voucher ? `: ${them} was vouched for by ${voucher}` : ""}.`);
  }

  return [opening, ...parts].join(" ");
}

// ---- community standing -------------------------------------------------------

export const TIERS = [
  { name: "New Kikier", min: 0, tone: "bg-paper text-ink-2" },
  { name: "Regular", min: 4, tone: "bg-sky text-wine" },
  { name: "Local", min: 10, tone: "bg-olive text-wine" },
  { name: "Legend", min: 18, tone: "bg-butter text-wine" },
] as const;

/** Points for giving back: hosting, staying well, writing in guest books, vouching and connecting. */
export function standing(g: TrustGraph, id: string) {
  const hosted = g.guestbook.filter((r) => (r.authorRole === "host" ? r.authorId : r.subjectId) === id).length;
  const stayed = g.guestbook.filter((r) => (r.authorRole === "host" ? r.subjectId : r.authorId) === id).length;
  const wrote = g.guestbook.filter((r) => r.authorId === id).length;
  const vouched = [...g.members.values()].filter((m) => m.vouchedBy === id && m.status === "approved").length;
  const friends = neighbours(g, id).length;
  const points = hosted * 3 + stayed * 2 + wrote + vouched * 2 + friends;
  const tier = [...TIERS].reverse().find((t) => points >= t.min)!;
  const next = TIERS[TIERS.indexOf(tier) + 1];
  return { points, tier, next, breakdown: { hosted, stayed, wrote, vouched, friends } };
}
