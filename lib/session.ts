import { and, eq, gt, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/db";
import { members, sessions } from "@/db/schema";
import { hashToken, newSessionToken } from "./auth";

export const SESSION_COOKIE = "kiki_session";
const SESSION_DAYS = 30;

/** The signed-in member, or null. Cached so the header and page share one lookup per request. */
export const getViewer = cache(async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [row] = await db
    .select({ member: members })
    .from(sessions)
    .innerJoin(members, eq(members.id, sessions.memberId))
    .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, sql`now()`)));
  return row?.member ?? null;
});

export async function requireMember() {
  const viewer = await getViewer();
  if (!viewer) redirect("/signin");
  if (viewer.status !== "approved") redirect("/status");
  return viewer;
}

/** Member-only pages (matches, hosting, profile, invites). The Kiki team goes to its desk instead. */
export async function requireClubMember() {
  const viewer = await requireMember();
  if (viewer.role === "staff") redirect("/kiki");
  return viewer;
}

/** Kiki team only (the team desk and its actions). */
export async function requireStaff() {
  const viewer = await getViewer();
  if (!viewer) redirect("/signin?next=/kiki");
  if (viewer.role !== "staff") redirect("/club");
  return viewer;
}

/** Start a new session: a random token in an httpOnly cookie, its hash in the database. */
export async function setSession(memberId: string) {
  const token = newSessionToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await db.insert(sessions).values({ tokenHash: hashToken(token), memberId, expiresAt: expiresAt.toISOString() });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
  jar.delete(SESSION_COOKIE);
}
