import type { Match } from "./types";

/** Is it this member's turn to act on the match? */
export function needsMe(m: Match, memberId: string) {
  const isGuest = m.guestId === memberId;
  if (m.status === "introduced") return !(isGuest ? m.guestOk : m.hostOk);
  if (m.status === "agreement") return !(isGuest ? m.guestSignature : m.hostSignature);
  if (m.status === "payment") return isGuest;
  return false;
}
