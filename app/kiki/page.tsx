import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { StatusPill } from "@/components/match-status";
import { SubmitButton } from "@/components/submit-button";
import { introduceAction, resetDemoAction, reviewApplicationAction } from "@/lib/actions";
import { affinity, mutualFriendNote } from "@/lib/affinity";
import { getAllMatches, getMembers, getTrustGraph } from "@/lib/db";
import { COUNTRIES, FLAGS, firstName, fmtDate, fmtRange } from "@/lib/format";
import { requireStaff } from "@/lib/session";

export const metadata: Metadata = { title: "Team desk" };

export default function KikiDesk() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div>
          <span className="chip !bg-butter/60 !text-wine">Kiki team only</span>
          <h1 className="display mt-3 text-5xl">Team desk</h1>
          <p className="mt-3 max-w-lg">Review applications and matchmake requests. Only staff accounts can see this page.</p>
        </div>
        <form action={resetDemoAction}>
          <SubmitButton className="btn-ghost" pendingText="Resetting…">Reset demo data</SubmitButton>
        </form>
      </div>
      <Suspense fallback={<div className="mt-12 h-96 animate-pulse rounded-3xl bg-white" />}>
        <Desk />
      </Suspense>
    </div>
  );
}

async function Desk() {
  await requireStaff();
  const [members, matches, g] = await Promise.all([getMembers(), getAllMatches(), getTrustGraph()]);
  const friendships = [...g.adj.values()].reduce((n, row) => n + row.size, 0) / 2;
  const pending = members.filter((m) => m.status === "pending").sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const requests = matches.filter((m) => m.status === "requested");
  const inFlight = matches.filter((m) => m.status !== "requested");
  const approved = members.filter((m) => m.status === "approved").length;

  return (
    <>
      <dl className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          ["Members", approved],
          ["Waitlist", pending.length],
          ["Requests to matchmake", requests.length],
          ["Connections mapped", friendships],
        ].map(([l, v]) => (
          <div key={String(l)} className="card p-5">
            <dt className="text-sm text-mute">{l}</dt>
            <dd className="mt-1 font-display text-4xl font-black text-wine">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-12 grid gap-12 lg:grid-cols-2">
        <section>
          <Heading title="Waitlist" count={pending.length} />
          {pending.length === 0 ? (
            <Empty>All caught up — nobody waiting.</Empty>
          ) : (
            <ul className="space-y-4">
              {pending.map((m) => (
                <li key={m.id} className="card p-6">
                  <div className="flex items-start gap-4">
                    <Avatar name={m.name} size={44} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="font-semibold text-ink">{m.name} {FLAGS[m.from]}</p>
                        <p className="text-xs text-mute">{fmtDate(m.createdAt)}</p>
                      </div>
                      <p className="text-sm text-mute">
                        {m.occupation} · {m.area} · {COUNTRIES.find((c) => c.code === m.from)?.label} · wants to {m.intent === "both" ? "host & stay" : m.intent === "guest" ? "stay" : "host"}
                      </p>
                      <p className="mt-3 text-[15px] leading-relaxed">&ldquo;{m.about}&rdquo;</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {m.instagram && <span className="chip">{m.instagram}</span>}
                        {m.applicationLink && (
                          <a href={m.applicationLink} target="_blank" rel="noreferrer" className="chip !bg-sky !text-wine hover:underline">▶ Application video / slides</a>
                        )}
                      </div>
                      <form action={reviewApplicationAction} className="mt-4 flex gap-2">
                        <input type="hidden" name="memberId" value={m.id} />
                        <SubmitButton name="decision" value="approve" className="btn-wine !py-2" pendingText="…">Welcome in</SubmitButton>
                        <button name="decision" value="decline" className="btn-ghost !py-2">Not now</button>
                      </form>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <Heading title="Matchmaking" count={requests.length} />
          {requests.length === 0 ? (
            <Empty>No requests waiting for an intro.</Empty>
          ) : (
            <ul className="space-y-4">
              {requests.map((x) => {
                const host = g.members.get(x.hostId);
                const guest = g.members.get(x.guestId);
                const a = host && guest ? affinity(g, host, guest) : null;
                const suggested = a && host && guest
                  ? mutualFriendNote(g, host, guest, a, `${firstName(host.name)}, meet ${firstName(guest.name)}!`)
                  : `${firstName(x.guest.name)} is a ${x.guest.occupation.toLowerCase()} from ${x.guest.area}. ${firstName(x.host.name)}, we reckon they'd look after your place really well!`;
                return (
                <li key={x.id} className="card p-6">
                  <p className="eyebrow">{x.listing.area} · {fmtRange(x.startDate, x.endDate)}</p>
                  <p className="mt-1 text-xl font-bold text-wine">{x.listing.title}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                    <Avatar name={x.guest.name} size={22} /> {x.guest.name} {FLAGS[x.guest.from]}
                    <span className="text-mute">→</span>
                    <Avatar name={x.host.name} size={22} /> {x.host.name} {FLAGS[x.host.from]}
                  </div>
                  <p className="mt-3 text-[15px] leading-relaxed">&ldquo;{x.guestNote}&rdquo;</p>
                  {a && a.reasons.length > 0 && (
                    <div className="mt-4 rounded-2xl bg-lilac p-4">
                      <p className="text-xs font-semibold tracking-wide text-wine-soft uppercase">Why they&apos;d click · score {a.score}</p>
                      <ul className="mt-2 space-y-1 text-sm">
                        {a.reasons.slice(0, 4).map((r) => <li key={r.text}>{r.icon} {r.text}</li>)}
                      </ul>
                    </div>
                  )}
                  <form action={introduceAction} className="mt-4 space-y-3">
                    <input type="hidden" name="matchId" value={x.id} />
                    <label className="label" htmlFor={`note-${x.id}`}>Intro note, drafted by Kiki from what they share (both see it in their chat)</label>
                    <textarea
                      id={`note-${x.id}`}
                      name="kikiNote"
                      rows={5}
                      className="field resize-none text-sm leading-relaxed"
                      defaultValue={suggested}
                    />
                    <div className="flex gap-2">
                      <SubmitButton name="decision" value="introduce" className="btn-wine !py-2" pendingText="…">Make the intro</SubmitButton>
                      <button name="decision" value="decline" className="btn-ghost !py-2">Not a fit</button>
                    </div>
                  </form>
                </li>
                );
              })}
            </ul>
          )}

          <div className="mt-12">
            <Heading title="In progress" count={inFlight.length} />
            <ul className="card divide-y divide-line">
              {inFlight.map((x) => (
                <li key={x.id} className="flex items-center justify-between gap-4 px-5 py-4 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">{x.listing.title}</p>
                    <p className="text-mute">{firstName(x.guest.name)} → {firstName(x.host.name)}</p>
                  </div>
                  <StatusPill status={x.status} />
                </li>
              ))}
              {inFlight.length === 0 && <li className="px-5 py-4 text-sm text-mute">Nothing yet.</li>}
            </ul>
          </div>
        </section>
      </div>

      <p className="mt-10 text-xs text-mute">
        Tip: <Link href="/signin" className="underline">sign in as Sam</Link> to see the member side of each intro.
      </p>
    </>
  );
}

function Heading({ title, count }: { title: string; count: number }) {
  return (
    <div className="mb-5 flex items-center gap-3">
      <h2 className="text-2xl font-bold text-wine">{title}</h2>
      <span className="rounded-full bg-wine px-2.5 py-0.5 text-xs font-bold text-white">{count}</span>
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <div className="card p-10 text-center">{children}</div>;
}
