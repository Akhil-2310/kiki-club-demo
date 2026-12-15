import type { Metadata } from "next";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { getInvitees } from "@/lib/db";
import { FLAGS, fmtDate } from "@/lib/format";
import { requireClubMember } from "@/lib/session";
import { CopyButton } from "./copy-button";

export const metadata: Metadata = { title: "Invite a friend" };

export default function InvitePage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-white" />}>
        <Invite />
      </Suspense>
    </div>
  );
}

async function Invite() {
  const viewer = await requireClubMember();
  const invitees = await getInvitees(viewer.id);
  const link = `/join?code=${viewer.inviteCode}`;

  return (
    <>
      <h1 className="display text-5xl">Bring a friend into the club</h1>
      <p className="mt-4 text-lg leading-relaxed">
        Your invite code gets a friend straight in — no waitlist. Only share it with people you&apos;d happily have stay in
        your own home, because you&apos;re vouching for them.
      </p>

      <div className="relative mt-10 overflow-hidden rounded-[32px] bg-wine p-8 text-white sm:p-10">
        <p className="text-sm font-medium text-white/70">Your invite code</p>
        <p className="mt-2 font-mono text-4xl font-bold tracking-widest sm:text-5xl">{viewer.inviteCode}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <CopyButton text={viewer.inviteCode} label="Copy code" />
          <CopyButton text={link} label="Copy invite link" />
        </div>
      </div>

      <section className="mt-12">
        <h2 className="text-lg font-bold text-wine">Friends you&apos;ve vouched for ({invitees.length})</h2>
        {invitees.length === 0 ? (
          <p className="card mt-4 p-8 text-center">No one yet — your first invite is waiting!</p>
        ) : (
          <ul className="card mt-4 divide-y divide-line">
            {invitees.map((f) => (
              <li key={f.id} className="flex items-center gap-4 px-5 py-4">
                <Avatar name={f.name} size={40} />
                <div className="flex-1">
                  <p className="font-semibold text-ink">{f.name} {FLAGS[f.from]}</p>
                  <p className="text-sm text-mute">{f.area} · joined {fmtDate(f.createdAt)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
