import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { trustHint } from "@/components/trust";
import { affinity } from "@/lib/affinity";
import { getConversation, getMessages, getTrustGraph } from "@/lib/db";
import { FLAGS, firstName, fmtRange } from "@/lib/format";
import { requireMember } from "@/lib/session";
import { Thread } from "./thread";

export const metadata: Metadata = { title: "Chat" };

export default function ChatPage(props: PageProps<"/club/messages/[id]">) {
  return (
    <Suspense fallback={<div className="m-6 flex-1 animate-pulse rounded-2xl bg-paper" />}>
      <Chat params={props.params} />
    </Suspense>
  );
}

async function Chat({ params }: { params: PageProps<"/club/messages/[id]">["params"] }) {
  const viewer = await requireMember();
  const { id } = await params;
  const c = await getConversation(id, viewer.id);
  if (!c) notFound();
  const [messages, g] = await Promise.all([getMessages(c.id), getTrustGraph()]);
  const other = c.others[0];
  const isStaff = viewer.role === "staff";
  const a = !isStaff && other && g.members.has(other.id) ? affinity(g, viewer, g.members.get(other.id)!) : null;
  const hint = a ? trustHint(a) : null;
  const people = Object.fromEntries(c.members.map((x) => [x.member.id, { name: x.member.name, first: firstName(x.member.name) }]));

  return (
    <>
      <header className="flex items-center gap-3 border-b border-line px-5 py-4">
        <Link href="/club/messages" className="mr-1 text-mute md:hidden" aria-label="Back to chats">←</Link>
        {other && <Avatar name={other.name} size={40} />}
        <div className="min-w-0 flex-1">
          <Link href={other ? `/club/members/${other.id}` : "#"} className="font-semibold text-ink hover:text-wine">
            {c.others.map((o) => `${firstName(o.name)} ${FLAGS[o.from]}`).join(", ")}
          </Link>
          <p className="truncate text-xs text-mute">
            {c.match ? `🏡 ${c.match.listing.title} · ${fmtRange(c.match.startDate, c.match.endDate)}` : hint ?? other?.occupation}
          </p>
        </div>
        {c.match && <Link href={isStaff ? "/kiki" : `/club/matches/${c.match.id}`} className="btn-ghost !px-4 !py-2 !text-sm">{isStaff ? "Team desk" : "View match"}</Link>}
      </header>
      <Thread
        conversationId={c.id}
        viewerId={viewer.id}
        people={people}
        kikiIds={c.kikiIds}
        initial={messages.map((m) => ({ id: m.id, authorId: m.authorId, body: m.body, createdAt: m.createdAt }))}
        placeholder={isStaff ? "Reply as Kiki…" : other ? `Message ${firstName(other.name)}…` : "Write a message…"}
      />
    </>
  );
}
