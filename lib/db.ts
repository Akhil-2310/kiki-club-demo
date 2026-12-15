import { and, asc, desc, eq, gt, gte, inArray, isNull, lte, ne, or, sql } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { connections, conversationMembers, conversations, listings, matches, members, messages, reviews } from "@/db/schema";
import { buildGraph } from "./affinity";
import { hashPassword } from "./auth";
import { demoPassword } from "./demo";
import { seed } from "./seed";
import type { Listing, ListingType, Member } from "./types";

/** Data access for pages. Writes live in lib/actions.ts. */

export const id = (prefix: string) => `${prefix}_${Math.random().toString(36).slice(2, 10)}`;

export function newInviteCode(name: string) {
  const stem = name.replace(/[^a-z]/gi, "").slice(0, 4).toUpperCase() || "KIKI";
  return `${stem}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

/** Wipe everything and load the demo seed (used by `npm run db:seed` and the team desk). */
export async function resetDb() {
  const data = seed();
  // Every seeded account gets the shared demo password (DEMO_PASSWORD).
  const passwordHash = await hashPassword(demoPassword());
  await db.transaction(async (tx) => {
    for (const t of [messages, conversationMembers, conversations, connections, reviews, matches, listings, members]) await tx.delete(t);
    await tx.insert(members).values(data.members.map((m) => ({ ...m, passwordHash })));
    await tx.insert(listings).values(data.listings);
    await tx.insert(matches).values(data.matches);
    await tx.insert(reviews).values(data.reviews);
    await tx.insert(connections).values(data.connections.map((c) => (c.aId < c.bId ? c : { ...c, aId: c.bId, bId: c.aId })));
    await tx.insert(conversations).values(data.conversations);
    await tx.insert(conversationMembers).values(data.conversationMembers);
    await tx.insert(messages).values(data.messages);
  });
}

// ---- members --------------------------------------------------------------

export async function getMember(memberId: string) {
  return db.query.members.findFirst({ where: eq(members.id, memberId) });
}

export async function getMemberByEmail(email: string) {
  return db.query.members.findFirst({ where: eq(members.email, email.trim().toLowerCase()) });
}

export async function getMemberByInviteCode(code: string) {
  return db.query.members.findFirst({
    where: and(eq(members.inviteCode, code.trim().toUpperCase()), eq(members.status, "approved")),
  });
}

/** Club members (not Kiki staff accounts). */
export async function getMembers() {
  return db.query.members.findMany({ where: eq(members.role, "member"), orderBy: desc(members.createdAt) });
}

/** Members this person has vouched for with their invite code. */
export async function getInvitees(memberId: string) {
  return db.query.members.findMany({ where: eq(members.vouchedBy, memberId), orderBy: asc(members.createdAt) });
}

// ---- listings -------------------------------------------------------------

export type ListingFilter = { type?: ListingType; area?: string; month?: string };

export async function getListings(filter: ListingFilter = {}) {
  const conds = [];
  if (filter.type) conds.push(eq(listings.type, filter.type));
  if (filter.area) conds.push(eq(listings.area, filter.area));
  if (filter.month) {
    conds.push(lte(listings.availableFrom, `${filter.month}-28`), gte(listings.availableTo, `${filter.month}-01`));
  }
  const rows = await db.query.listings.findMany({
    where: conds.length ? and(...conds) : undefined,
    with: { host: true },
    orderBy: desc(listings.createdAt),
  });
  return withVouchers(rows);
}

export async function getListing(listingId: string) {
  const row = await db.query.listings.findFirst({ where: eq(listings.id, listingId), with: { host: true } });
  return row ? (await withVouchers([row]))[0] : undefined;
}

/** Adds `hostVoucher`: the name of whoever vouched for the host. */
async function withVouchers<T extends Listing & { host: Member }>(rows: T[]) {
  const ids = [...new Set(rows.map((r) => r.host.vouchedBy).filter((v): v is string => !!v && v !== "kiki"))];
  const vouchers = ids.length ? await db.select({ id: members.id, name: members.name }).from(members).where(inArray(members.id, ids)) : [];
  const names = new Map(vouchers.map((v) => [v.id, v.name]));
  return rows.map((r) => ({
    ...r,
    hostVoucher: r.host.vouchedBy === "kiki" ? "the Kiki team" : r.host.vouchedBy ? names.get(r.host.vouchedBy) : undefined,
  }));
}

// ---- matches --------------------------------------------------------------

const matchWith = { listing: true, guest: true, host: true } as const;

export async function getMatchesFor(memberId: string) {
  return db.query.matches.findMany({
    where: or(eq(matches.guestId, memberId), eq(matches.hostId, memberId)),
    with: matchWith,
    orderBy: desc(matches.createdAt),
  });
}

export async function getMatch(matchId: string) {
  return db.query.matches.findFirst({ where: eq(matches.id, matchId), with: matchWith });
}

export async function getAllMatches() {
  return db.query.matches.findMany({ with: matchWith, orderBy: desc(matches.createdAt) });
}

// ---- reviews --------------------------------------------------------------

export async function getReviews(opts: { subjectId?: string; matchId?: string } = {}) {
  const conds = [];
  if (opts.subjectId) conds.push(eq(reviews.subjectId, opts.subjectId));
  if (opts.matchId) conds.push(eq(reviews.matchId, opts.matchId));
  return db.query.reviews.findMany({
    where: conds.length ? and(...conds) : undefined,
    with: { author: true, subject: true },
    orderBy: desc(reviews.createdAt),
  });
}

// ---- trust graph ------------------------------------------------------------

/**
 * Everyone in the club, how they know each other, and the guest book, as one in-memory graph.
 * Fine for thousands of members; beyond that, precompute circles in a job or a graph store.
 * Wrapped in React `cache` so one request builds it once.
 */
export const getTrustGraph = cache(async () => {
  const [ms, cs, gb] = await Promise.all([
    db.query.members.findMany({ where: and(eq(members.status, "approved"), eq(members.role, "member")) }),
    db.select().from(connections),
    db.select({ id: reviews.id, authorId: reviews.authorId, subjectId: reviews.subjectId, authorRole: reviews.authorRole, area: reviews.area, body: reviews.body, highlights: reviews.highlights }).from(reviews).orderBy(desc(reviews.createdAt)),
  ]);
  return buildGraph(ms, cs, gb);
});

export async function getConnectionsOf(memberId: string) {
  return db.select().from(connections).where(or(eq(connections.aId, memberId), eq(connections.bId, memberId)));
}

export async function getListingsByHost(hostId: string) {
  return db.query.listings.findMany({ where: eq(listings.hostId, hostId), orderBy: desc(listings.createdAt) });
}

// ---- messaging ----------------------------------------------------------------

/** The viewer's conversations, newest first, with the other people, last message and unread count. */
export async function getInbox(memberId: string) {
  const mine = await db.select({ id: conversationMembers.conversationId, lastReadAt: conversationMembers.lastReadAt }).from(conversationMembers).where(eq(conversationMembers.memberId, memberId));
  if (!mine.length) return [];
  const ids = mine.map((c) => c.id);
  const readAt = new Map(mine.map((c) => [c.id, c.lastReadAt]));
  const rows = await db.query.conversations.findMany({
    where: inArray(conversations.id, ids),
    with: {
      members: { with: { member: true } },
      match: { with: { listing: true } },
      messages: { orderBy: desc(messages.createdAt), limit: 1 },
    },
    orderBy: desc(conversations.lastMessageAt),
  });
  const unread = await db
    .select({ id: messages.conversationId, n: sql<number>`count(*)::int` })
    .from(messages)
    .innerJoin(conversationMembers, and(eq(conversationMembers.conversationId, messages.conversationId), eq(conversationMembers.memberId, memberId)))
    .where(and(inArray(messages.conversationId, ids), or(isNull(messages.authorId), ne(messages.authorId, memberId)), or(isNull(conversationMembers.lastReadAt), gt(messages.createdAt, conversationMembers.lastReadAt))))
    .groupBy(messages.conversationId);
  const unreadBy = new Map(unread.map((u) => [u.id, u.n]));
  return rows.map((c) => ({
    ...c,
    others: othersIn(c.members, memberId),
    last: c.messages[0],
    lastByKiki: isKikiAuthor(c.members, c.messages[0]?.authorId ?? null),
    unread: unreadBy.get(c.id) ?? 0,
    lastReadAt: readAt.get(c.id) ?? null,
  }));
}

export async function getUnreadCount(memberId: string) {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(messages)
    .innerJoin(conversationMembers, and(eq(conversationMembers.conversationId, messages.conversationId), eq(conversationMembers.memberId, memberId)))
    .where(and(or(isNull(messages.authorId), ne(messages.authorId, memberId)), or(isNull(conversationMembers.lastReadAt), gt(messages.createdAt, conversationMembers.lastReadAt))));
  return row?.n ?? 0;
}

/** A conversation the member belongs to, or undefined. */
export async function getConversation(conversationId: string, memberId: string) {
  const c = await db.query.conversations.findFirst({
    where: eq(conversations.id, conversationId),
    with: { members: { with: { member: true } }, match: { with: { listing: true } } },
  });
  if (!c || !c.members.some((m) => m.memberId === memberId)) return undefined;
  return {
    ...c,
    others: othersIn(c.members, memberId),
    kikiIds: c.members.filter((x) => x.member.role === "staff").map((x) => x.member.id),
  };
}

/** The Kiki team sits in every match chat but shows up as "Kiki", not as a person. */
function othersIn(ms: { member: Member }[], viewerId: string) {
  return ms.map((x) => x.member).filter((m) => m.id !== viewerId && m.role !== "staff");
}

function isKikiAuthor(ms: { member: Member }[], authorId: string | null) {
  return authorId === null || ms.some((x) => x.member.id === authorId && x.member.role === "staff");
}

export async function getMessages(conversationId: string, after?: string) {
  return db.query.messages.findMany({
    where: after ? and(eq(messages.conversationId, conversationId), gt(messages.createdAt, after)) : eq(messages.conversationId, conversationId),
    orderBy: asc(messages.createdAt),
  });
}

export async function getMatchConversationId(matchId: string) {
  const [c] = await db.select({ id: conversations.id }).from(conversations).where(eq(conversations.matchId, matchId));
  return c?.id;
}

export type ListingWithHost = NonNullable<Awaited<ReturnType<typeof getListing>>>;
export type HydratedMatch = NonNullable<Awaited<ReturnType<typeof getMatch>>>;
