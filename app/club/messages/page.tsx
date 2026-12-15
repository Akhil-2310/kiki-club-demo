import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { getInbox } from "@/lib/db";
import { firstName } from "@/lib/format";
import { requireMember } from "@/lib/session";

export const metadata: Metadata = { title: "Messages" };

export default function MessagesPage() {
  return (
    <Suspense fallback={null}>
      <Empty />
    </Suspense>
  );
}

async function Empty() {
  const viewer = await requireMember();
  const inbox = await getInbox(viewer.id);
  return (
    <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
      <p className="text-5xl">💬</p>
      <p className="display mt-4 text-3xl">Your chats</p>
      <p className="mt-2 max-w-sm text-mute">Every match gets a chat with Kiki in it, and you can message anyone in the club from their profile.</p>
      {/* On small screens the inbox column is hidden, so list chats here too. */}
      <ul className="mt-6 w-full max-w-sm space-y-2 md:hidden">
        {inbox.map((c) => (
          <li key={c.id}>
            <Link href={`/club/messages/${c.id}`} className="flex items-center gap-3 rounded-2xl bg-paper px-4 py-3 text-left">
              <Avatar name={c.others[0]?.name ?? "Kiki"} size={36} />
              <span className="flex-1 font-semibold text-ink">{c.others.map((o) => firstName(o.name)).join(", ")}</span>
              {c.unread > 0 && <span className="rounded-full bg-wine px-2 text-xs font-bold text-white">{c.unread}</span>}
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/club/circle" className="btn-ghost mt-6">Find people in your circle</Link>
    </div>
  );
}
