"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { connections, conversationMembers, conversations, listings, matches, members, messages, reviews } from "@/db/schema";
import { getConversation, getMemberByEmail, getMemberByInviteCode, id, newInviteCode, resetDb } from "./db";
import { firstName, fmtDate, nightsBetween } from "./format";
import { MIN_PASSWORD, hashPassword, verifyPassword } from "./auth";
import { DEMO_ACCOUNTS, isDemoMode } from "./demo";
import { approxCoords } from "./geo";
import { MIN_NIGHTS } from "./pricing";
import { clearSession, getViewer, requireMember, requireStaff, setSession } from "./session";
import type { Chapter, ConnectionKind, Country, Listing, Member } from "./types";

export type FormState = { error?: string; ok?: boolean } | undefined;

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const now = () => new Date().toISOString();

function profileFrom(fd: FormData) {
  return {
    name: str(fd, "name"),
    email: str(fd, "email").toLowerCase(),
    from: (str(fd, "from") || "OTHER") as Country,
    area: str(fd, "area"),
    occupation: str(fd, "occupation"),
    instagram: str(fd, "instagram") || null,
    intent: (str(fd, "intent") || "both") as Member["intent"],
  };
}

async function validateProfile(p: ReturnType<typeof profileFrom>, password: string) {
  if (!p.name || !p.email || !p.area || !p.occupation) return "A few fields are still empty.";
  if (!/^\S+@\S+\.\S+$/.test(p.email)) return "That email doesn't look quite right.";
  if (password.length < MIN_PASSWORD) return `Pick a password with at least ${MIN_PASSWORD} characters.`;
  if (await getMemberByEmail(p.email)) return "There's already an account with that email. Try signing in.";
}

// ---- joining --------------------------------------------------------------

/** Step 1 of joining with a code: tell the person who vouched for them. */
export async function lookupInviteAction(code: string) {
  const voucher = await getMemberByInviteCode(code);
  return voucher ? { ok: true as const, voucher: firstName(voucher.name) } : { ok: false as const };
}

export async function joinWithCodeAction(_: FormState, fd: FormData): Promise<FormState> {
  const voucher = await getMemberByInviteCode(str(fd, "code"));
  if (!voucher) return { error: "That invite code doesn't match anyone in the club." };
  const p = profileFrom(fd);

  // Someone already on the waitlist who gets a code from a friend skips the queue.
  const existing = await getMemberByEmail(p.email);
  const viewer = await getViewer();
  if (existing && existing.status === "pending" && viewer?.id === existing.id) {
    await db.update(members).set({ status: "approved", vouchedBy: voucher.id }).where(eq(members.id, existing.id));
    redirect("/club?welcome=1");
  }

  const password = String(fd.get("password") ?? "");
  const err = await validateProfile(p, password);
  if (err) return { error: err };

  const memberId = id("m");
  await db.insert(members).values({
    ...p,
    id: memberId,
    passwordHash: await hashPassword(password),
    about: str(fd, "about"),
    status: "approved",
    vouchedBy: voucher.id,
    inviteCode: newInviteCode(p.name),
  });
  await setSession(memberId);
  redirect("/club?welcome=1");
}

export async function applyAction(_: FormState, fd: FormData): Promise<FormState> {
  const p = profileFrom(fd);
  const about = str(fd, "about");
  const password = String(fd.get("password") ?? "");
  const err = await validateProfile(p, password);
  if (err) return { error: err };
  if (about.length < 40) return { error: "Tell us a bit more about yourself — we want to get to know you like a friend would." };

  const memberId = id("m");
  await db.insert(members).values({
    ...p,
    id: memberId,
    about,
    passwordHash: await hashPassword(password),
    applicationLink: str(fd, "applicationLink") || null,
    status: "pending",
    inviteCode: newInviteCode(p.name),
  });
  await setSession(memberId);
  redirect("/status");
}

const landingFor = (m: Member) => (m.role === "staff" ? "/kiki" : m.status === "approved" ? "/club" : "/status");

export async function signInAction(_: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, "email");
  const password = String(fd.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };
  const member = await getMemberByEmail(email);
  // Same message either way, so the form doesn't reveal who's a member.
  if (!(await verifyPassword(password, member?.passwordHash)) || !member) return { error: "That email and password don't match." };
  await setSession(member.id);
  const next = str(fd, "next");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : landingFor(member));
}

/** One-click sign-in for the demo accounts. Only works when DEMO_MODE=true. */
export async function demoSignInAction(fd: FormData) {
  if (!isDemoMode()) redirect("/signin");
  const email = str(fd, "email");
  if (!DEMO_ACCOUNTS.some((a) => a.email === email)) redirect("/signin");
  const member = await getMemberByEmail(email);
  if (!member) redirect("/signin");
  await setSession(member.id);
  redirect(landingFor(member));
}

export async function signOutAction() {
  await clearSession();
  redirect("/");
}

// ---- listings -------------------------------------------------------------

const FALLBACK_PHOTOS = ["1600047509807-ba8f99d2cdde", "1618221195710-dd6b41faaea6", "1560448204-e02f11c3d0e2"].map(
  (p) => `https://images.unsplash.com/photo-${p}?auto=format&fit=crop&w=1400&q=80`,
);

export async function createListingAction(_: FormState, fd: FormData): Promise<FormState> {
  const viewer = await requireMember();
  const required = ["title", "area", "nightlyRate", "availableFrom", "availableTo", "description"];
  if (required.some((k) => !str(fd, k))) return { error: "Please fill in everything marked with *." };
  if (nightsBetween(str(fd, "availableFrom"), str(fd, "availableTo")) < MIN_NIGHTS) {
    return { error: `Kiki stays are at least ${MIN_NIGHTS} nights — check your dates.` };
  }

  const photos = str(fd, "photos")
    .split(/\s+/)
    .filter((p) => /^https:\/\/images\.unsplash\.com\//.test(p));

  const type = (str(fd, "type") || "room") as Listing["type"];
  const listingId = id("l");
  await db.insert(listings).values({
    id: listingId,
    hostId: viewer.id,
    type,
    title: str(fd, "title"),
    area: str(fd, "area"),
    bedrooms: Number(str(fd, "bedrooms") || 1),
    flatmates: type === "home" ? 0 : Number(str(fd, "flatmates") || 0),
    nightlyRate: Number(str(fd, "nightlyRate")),
    availableFrom: str(fd, "availableFrom"),
    availableTo: str(fd, "availableTo"),
    description: str(fd, "description"),
    houseNotes: str(fd, "houseNotes"),
    amenities: fd.getAll("amenities").map(String),
    photos: photos.length ? photos : FALLBACK_PHOTOS,
    ...approxCoords(str(fd, "area")),
  });
  revalidatePath("/club");
  redirect(`/club/listings/${listingId}?new=1`);
}

// ---- matchmaking ----------------------------------------------------------

export async function requestMatchAction(_: FormState, fd: FormData): Promise<FormState> {
  const viewer = await requireMember();
  const listingId = str(fd, "listingId");
  const startDate = str(fd, "startDate");
  const endDate = str(fd, "endDate");
  const guestNote = str(fd, "guestNote");
  if (!startDate || !endDate || !guestNote) return { error: "Add your dates and a short note for the host." };
  if (nightsBetween(startDate, endDate) < MIN_NIGHTS) return { error: `Stays are at least ${MIN_NIGHTS} nights.` };

  const listing = await db.query.listings.findFirst({ where: eq(listings.id, listingId) });
  if (!listing) return { error: "That place is no longer listed." };
  if (listing.hostId === viewer.id) return { error: "This one's yours!" };
  if (startDate < listing.availableFrom || endDate > listing.availableTo) {
    return { error: "Those dates are outside when the place is available." };
  }

  const matchId = id("x");
  await db.insert(matches).values({ id: matchId, listingId, guestId: viewer.id, hostId: listing.hostId, startDate, endDate, guestNote });
  revalidatePath("/club/matches");
  redirect(`/club/matches/${matchId}`);
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Post a message from Kiki into a match's chat, creating the chat on first use. */
async function postKikiMessage(tx: Tx, m: { id: string; guestId: string; hostId: string }, body: string) {
  let [c] = await tx.select({ id: conversations.id }).from(conversations).where(eq(conversations.matchId, m.id));
  if (!c) {
    c = { id: id("c") };
    await tx.insert(conversations).values({ id: c.id, kind: "match", matchId: m.id });
    const staff = await tx.select({ id: members.id }).from(members).where(eq(members.role, "staff"));
    await tx.insert(conversationMembers).values([
      { conversationId: c.id, memberId: m.guestId },
      { conversationId: c.id, memberId: m.hostId },
      ...staff.map((s) => ({ conversationId: c.id, memberId: s.id })), // the Kiki team can read and reply as Kiki
    ]);
  }
  await tx.insert(messages).values({ id: id("msg"), conversationId: c.id, authorId: null, body });
  await tx.update(conversations).set({ lastMessageAt: now() }).where(eq(conversations.id, c.id));
}

/** Load a match row inside a transaction with a row lock, so host and guest acting at once can't clobber each other. */
async function lockMatch(tx: Tx, matchId: string) {
  const [m] = await tx.select().from(matches).where(eq(matches.id, matchId)).for("update");
  return m;
}

export async function respondToIntroAction(fd: FormData) {
  const viewer = await requireMember();
  const matchId = str(fd, "matchId");
  const decision = str(fd, "decision");
  await db.transaction(async (tx) => {
    const m = await lockMatch(tx, matchId);
    if (!m || m.status !== "introduced") return;
    const isGuest = m.guestId === viewer.id;
    if (!isGuest && m.hostId !== viewer.id) return;
    if (decision === "decline") {
      await tx.update(matches).set({ status: "declined" }).where(eq(matches.id, matchId));
      return;
    }
    const guestOk = isGuest ? true : m.guestOk;
    const hostOk = isGuest ? m.hostOk : true;
    await tx
      .update(matches)
      .set({ guestOk, hostOk, status: guestOk && hostOk ? "agreement" : "introduced" })
      .where(eq(matches.id, matchId));
    if (guestOk && hostOk) await postKikiMessage(tx, m, "You're both in! 🎉 The sublet agreement is ready. Sign it from the match page whenever you're ready.");
  });
  revalidatePath(`/club/matches/${matchId}`);
  revalidatePath("/club/messages", "layout");
}

export async function signAgreementAction(_: FormState, fd: FormData): Promise<FormState> {
  const viewer = await requireMember();
  const matchId = str(fd, "matchId");
  const signature = str(fd, "signature");
  if (!fd.get("consent")) return { error: "Please confirm you've read the sublet agreement." };
  if (signature.toLowerCase() !== viewer.name.toLowerCase()) {
    return { error: `Type your full name exactly as “${viewer.name}” to sign.` };
  }
  await db.transaction(async (tx) => {
    const m = await lockMatch(tx, matchId);
    if (!m || m.status !== "agreement") return;
    const sig = { name: signature, at: now() };
    const guestSignature = m.guestId === viewer.id ? sig : m.guestSignature;
    const hostSignature = m.hostId === viewer.id ? sig : m.hostSignature;
    await tx
      .update(matches)
      .set({ guestSignature, hostSignature, status: guestSignature && hostSignature ? "payment" : "agreement" })
      .where(eq(matches.id, matchId));
    if (guestSignature && hostSignature) await postKikiMessage(tx, m, "Signed by you both ✍️ Last step: the deposit and rent come to Kiki to lock it in.");
  });
  revalidatePath("/club/messages", "layout");
  revalidatePath(`/club/matches/${matchId}`);
  return { ok: true };
}

/** Prototype: marks deposit + rent as paid. Replace with a real checkout (e.g. Stripe). */
export async function payAction(fd: FormData) {
  const viewer = await requireMember();
  const matchId = str(fd, "matchId");
  await db.transaction(async (tx) => {
    const [m] = await tx
      .update(matches)
      .set({ status: "confirmed", paidAt: now() })
      .where(and(eq(matches.id, matchId), eq(matches.status, "payment"), eq(matches.guestId, viewer.id)))
      .returning();
    if (m) await postKikiMessage(tx, m, `It's official! 🏡 Move-in is ${fmtDate(m.startDate)}. Sort keys and any house quirks right here.`);
  });
  revalidatePath(`/club/matches/${matchId}`);
  revalidatePath("/club/messages", "layout");
}

export async function leaveReviewAction(_: FormState, fd: FormData): Promise<FormState> {
  const viewer = await requireMember();
  const matchId = str(fd, "matchId");
  const body = str(fd, "body");
  if (body.length < 20) return { error: "Write a sentence or two. It really helps the club." };
  const highlights = fd.getAll("highlights").map(String).slice(0, 3);

  const m = await db.query.matches.findFirst({ where: eq(matches.id, matchId), with: { listing: true } });
  if (!m || m.status !== "confirmed") return { error: "You can review once the stay is confirmed." };
  const isGuest = m.guestId === viewer.id;
  if (!isGuest && m.hostId !== viewer.id) return { error: "Not your stay." };

  const inserted = await db
    .insert(reviews)
    .values({
      id: id("r"),
      matchId,
      authorId: viewer.id,
      subjectId: isGuest ? m.hostId : m.guestId,
      authorRole: isGuest ? "guest" : "host",
      area: m.listing.area,
      nights: nightsBetween(m.startDate, m.endDate),
      body,
      highlights,
    })
    .onConflictDoNothing({ target: [reviews.matchId, reviews.authorId] })
    .returning({ id: reviews.id });
  if (!inserted.length) return { error: "You've already signed this guest book." };

  revalidatePath(`/club/matches/${matchId}`);
  revalidatePath("/");
  return { ok: true };
}

// ---- kiki team desk -------------------------------------------------------
// Staff only (role = "staff").

export async function reviewApplicationAction(fd: FormData) {
  await requireStaff();
  const memberId = str(fd, "memberId");
  const approve = str(fd, "decision") === "approve";
  await db
    .update(members)
    .set(approve ? { status: "approved", vouchedBy: "kiki" } : { status: "declined" })
    .where(and(eq(members.id, memberId), eq(members.status, "pending")));
  revalidatePath("/kiki");
}

export async function introduceAction(fd: FormData) {
  await requireStaff();
  const matchId = str(fd, "matchId");
  const decline = str(fd, "decision") === "decline";
  const kikiNote = str(fd, "kikiNote") || "We think you two would be a great match!";
  await db.transaction(async (tx) => {
    const [m] = await tx
      .update(matches)
      .set(decline ? { status: "declined" } : { status: "introduced", kikiNote })
      .where(and(eq(matches.id, matchId), eq(matches.status, "requested")))
      .returning();
    if (m && !decline) await postKikiMessage(tx, m, kikiNote);
  });
  revalidatePath("/kiki");
  revalidatePath("/club", "layout");
}

// ---- messaging --------------------------------------------------------------

export type SentMessage = { id: string; authorId: string | null; body: string; createdAt: string };

export async function sendMessageAction(conversationId: string, body: string): Promise<{ error?: string; message?: SentMessage }> {
  const viewer = await requireMember();
  const text = body.trim().slice(0, 4000);
  if (!text) return { error: "Write something first." };
  if (!(await getConversation(conversationId, viewer.id))) return { error: "You're not in this chat." };
  const at = now();
  const [message] = await db.transaction(async (tx) => {
    const row = await tx.insert(messages).values({ id: id("msg"), conversationId, authorId: viewer.id, body: text }).returning();
    await tx.update(conversations).set({ lastMessageAt: at }).where(eq(conversations.id, conversationId));
    await tx.update(conversationMembers).set({ lastReadAt: at }).where(and(eq(conversationMembers.conversationId, conversationId), eq(conversationMembers.memberId, viewer.id)));
    return row;
  });
  return { message: { id: message.id, authorId: message.authorId, body: message.body, createdAt: message.createdAt } };
}

export async function markReadAction(conversationId: string) {
  const viewer = await requireMember();
  await db
    .update(conversationMembers)
    .set({ lastReadAt: now() })
    .where(and(eq(conversationMembers.conversationId, conversationId), eq(conversationMembers.memberId, viewer.id)));
}

/** Open (or create) a one-to-one chat with another member. */
export async function startConversationAction(fd: FormData) {
  const viewer = await requireMember();
  const otherId = str(fd, "memberId");
  const other = await db.query.members.findFirst({ where: and(eq(members.id, otherId), eq(members.status, "approved")) });
  if (!other || other.id === viewer.id) redirect("/club/messages");

  const mine = await db.select({ id: conversationMembers.conversationId }).from(conversationMembers).where(eq(conversationMembers.memberId, viewer.id));
  if (mine.length) {
    const shared = await db
      .select({ id: conversations.id })
      .from(conversations)
      .innerJoin(conversationMembers, eq(conversationMembers.conversationId, conversations.id))
      .where(and(eq(conversations.kind, "direct"), eq(conversationMembers.memberId, other.id), inArray(conversations.id, mine.map((c) => c.id))));
    if (shared[0]) redirect(`/club/messages/${shared[0].id}`);
  }

  const conversationId = id("c");
  await db.transaction(async (tx) => {
    await tx.insert(conversations).values({ id: conversationId, kind: "direct" });
    await tx.insert(conversationMembers).values([
      { conversationId, memberId: viewer.id, lastReadAt: now() },
      { conversationId, memberId: other.id },
    ]);
  });
  redirect(`/club/messages/${conversationId}`);
}

// ---- trust layer ------------------------------------------------------------

const KINDS: ConnectionKind[] = ["friend", "flatmate", "uni", "colleague", "family", "teammate"];

export async function addConnectionAction(_: FormState, fd: FormData): Promise<FormState> {
  const viewer = await requireMember();
  const otherId = str(fd, "memberId");
  const kind = (KINDS.includes(str(fd, "kind") as ConnectionKind) ? str(fd, "kind") : "friend") as ConnectionKind;
  const how = str(fd, "how").slice(0, 120);
  if (!otherId || otherId === viewer.id) return { error: "Pick someone else." };
  const [aId, bId] = [viewer.id, otherId].sort();
  await db
    .insert(connections)
    .values({ aId, bId, kind, how })
    .onConflictDoUpdate({ target: [connections.aId, connections.bId], set: { kind, how } });
  revalidatePath("/club", "layout");
  return { ok: true };
}

export async function removeConnectionAction(fd: FormData) {
  const viewer = await requireMember();
  const [aId, bId] = [viewer.id, str(fd, "memberId")].sort();
  await db.delete(connections).where(and(eq(connections.aId, aId), eq(connections.bId, bId)));
  revalidatePath("/club", "layout");
}

const tags = (v: string) => [...new Set(v.split(",").map((t) => t.trim()).filter(Boolean))].slice(0, 8);

export async function updateProfileAction(_: FormState, fd: FormData): Promise<FormState> {
  const viewer = await requireMember();
  const chapters: Chapter[] = [0, 1, 2]
    .map((i) => ({
      place: str(fd, `chapter${i}Place`),
      what: str(fd, `chapter${i}What`) || "lived",
      from: Number(str(fd, `chapter${i}From`)),
      to: Number(str(fd, `chapter${i}To`) || str(fd, `chapter${i}From`)),
    }))
    .filter((c) => c.place && c.from > 1950 && c.from <= 2100)
    .map((c) => ({ ...c, to: Math.max(c.from, c.to) }));
  await db
    .update(members)
    .set({
      about: str(fd, "about"),
      area: str(fd, "area") || viewer.area,
      occupation: str(fd, "occupation") || viewer.occupation,
      hometown: str(fd, "hometown") || null,
      university: str(fd, "university") || null,
      chapters,
      spots: tags(str(fd, "spots")),
      wishlist: tags(str(fd, "wishlist")),
      interests: tags(str(fd, "interests")),
    })
    .where(eq(members.id, viewer.id));
  revalidatePath("/club", "layout");
  return { ok: true };
}

export async function resetDemoAction() {
  const staff = await requireStaff();
  await resetDb(); // wipes members, which signs everyone out…
  if (await db.query.members.findFirst({ where: eq(members.id, staff.id) })) await setSession(staff.id); // …so sign the staff member back in
  revalidatePath("/", "layout");
}
