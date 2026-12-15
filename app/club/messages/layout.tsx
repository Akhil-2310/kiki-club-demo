import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { getInbox } from "@/lib/db";
import { firstName, fmtShort, fmtTime, parseTs } from "@/lib/format";
import { requireMember } from "@/lib/session";
import { InboxLink } from "./inbox-link";

export default function MessagesLayout({ children }: LayoutProps<"/club/messages">) {
  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <div className="card grid h-[calc(100vh-140px)] min-h-[520px] overflow-hidden md:grid-cols-[320px_1fr]">
        <aside className="hidden flex-col border-r border-line md:flex">
          <div className="px-5 pt-5 pb-3">
            <h1 className="display text-3xl">Messages</h1>
          </div>
          <Suspense fallback={<div className="m-4 h-64 animate-pulse rounded-2xl bg-paper" />}>
            <Inbox />
          </Suspense>
        </aside>
        <section className="flex min-h-0 flex-col">{children}</section>
      </div>
    </div>
  );
}

async function Inbox() {
  const viewer = await requireMember();
  const inbox = await getInbox(viewer.id);
  if (!inbox.length) return <p className="px-5 text-sm text-mute">No chats yet. Message someone from their profile, or get matched!</p>;
  const today = new Date().toISOString().slice(0, 10);
  return (
    <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2 pb-3">
      {inbox.map((c) => {
        const title = c.others.map((o) => firstName(o.name)).join(", ");
        const preview = c.last ? `${c.last.authorId === viewer.id ? "You: " : c.last.authorId === null ? "Kiki: " : ""}${c.last.body}` : "Say hi 👋";
        const when = c.last ? (parseTs(c.last.createdAt).toISOString().slice(0, 10) === today ? fmtTime(c.last.createdAt) : fmtShort(parseTs(c.last.createdAt).toISOString())) : "";
        return (
          <li key={c.id}>
            <InboxLink href={`/club/messages/${c.id}`}>
              <Avatar name={c.others[0]?.name ?? "Kiki"} size={44} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className={`truncate text-[15px] ${c.unread ? "font-bold text-ink" : "font-semibold text-ink"}`}>{title}</p>
                  <span className="shrink-0 text-[11px] text-mute">{when}</span>
                </div>
                {c.match && <p className="truncate text-xs font-medium text-wine-soft">🏡 {c.match.listing.area} stay</p>}
                <div className="flex items-center gap-2">
                  <p className={`truncate text-sm ${c.unread ? "font-medium text-ink" : "text-mute"}`}>{preview}</p>
                  {c.unread > 0 && <span className="ml-auto inline-flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full bg-wine px-1 text-[10px] font-bold text-white">{c.unread}</span>}
                </div>
              </div>
            </InboxLink>
          </li>
        );
      })}
    </ul>
  );
}
