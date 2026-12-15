"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Avatar } from "@/components/avatar";
import { markReadAction, sendMessageAction, type SentMessage } from "@/lib/actions";
import { fmtDay, fmtTime } from "@/lib/format";

type Person = { name: string; first: string };
type Msg = SentMessage & { pending?: boolean };

const POLL_MS = 3000;

export function Thread({ conversationId, viewerId, people, kikiIds, initial, placeholder }: { conversationId: string; viewerId: string; people: Record<string, Person>; kikiIds: string[]; initial: SentMessage[]; placeholder: string }) {
  const [messages, setMessages] = useState<Msg[]>(initial);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const router = useRouter();
  const bottom = useRef<HTMLDivElement>(null);
  const lastSeen = useRef(initial.at(-1)?.createdAt);
  const known = useRef(new Set(initial.map((m) => m.id)));

  // Mark as read on open, and refresh the inbox + nav badge.
  useEffect(() => {
    markReadAction(conversationId).then(() => router.refresh());
  }, [conversationId, router]);

  // Poll for new messages while the chat is open.
  useEffect(() => {
    let stopped = false;
    const tick = async () => {
      if (document.hidden) return;
      const qs = lastSeen.current ? `?after=${encodeURIComponent(lastSeen.current)}` : "";
      const res = await fetch(`/api/conversations/${conversationId}/messages${qs}`, { cache: "no-store" }).catch(() => null);
      if (!res?.ok || stopped) return;
      const { messages: fresh } = (await res.json()) as { messages: SentMessage[] };
      if (!fresh.length) return;
      lastSeen.current = fresh.at(-1)!.createdAt;
      const add = fresh.filter((m) => !known.current.has(m.id));
      if (!add.length) return;
      add.forEach((m) => known.current.add(m.id));
      setMessages((prev) => [...prev, ...add.filter((m) => !prev.some((p) => p.id === m.id))]);
      if (add.some((m) => m.authorId !== viewerId)) markReadAction(conversationId).then(() => router.refresh());
    };
    const t = setInterval(tick, POLL_MS);
    return () => {
      stopped = true;
      clearInterval(t);
    };
  }, [conversationId, viewerId, router]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  function send() {
    const body = draft.trim();
    if (!body) return;
    const temp: Msg = { id: `tmp-${Date.now()}`, authorId: viewerId, body, createdAt: new Date().toISOString(), pending: true };
    setMessages((prev) => [...prev, temp]);
    setDraft("");
    setError(null);
    startTransition(async () => {
      const res = await sendMessageAction(conversationId, body);
      if (res.error || !res.message) {
        setMessages((prev) => prev.filter((m) => m.id !== temp.id));
        setDraft(body);
        setError(res.error ?? "Couldn't send. Try again?");
        return;
      }
      lastSeen.current = res.message.createdAt;
      known.current.add(res.message.id);
      setMessages((prev) => prev.map((m) => (m.id === temp.id ? res.message! : m)));
      router.refresh();
    });
  }

  return (
    <>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-paper/60 px-4 py-6 sm:px-8">
        {messages.length === 0 && <p className="py-16 text-center text-mute">No messages yet. Say hi 👋</p>}
        {messages.map((m, i) => {
          const day = fmtDay(m.createdAt);
          const prev = messages[i - 1];
          const showDay = !prev || fmtDay(prev.createdAt) !== day;
          const mine = m.authorId === viewerId;
          const kiki = !mine && (m.authorId === null || kikiIds.includes(m.authorId));
          const grouped = prev && prev.authorId === m.authorId && !showDay;
          return (
            <div key={m.id}>
              {showDay && <p className="py-3 text-center text-[11px] font-semibold tracking-wide text-mute uppercase">{day}</p>}
              {kiki ? (
                <div className="mx-auto my-3 max-w-lg rounded-3xl bg-lilac px-5 py-4">
                  <p className="flex items-center gap-2 text-xs font-semibold text-wine-soft">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-wine text-[10px] text-white">K</span>
                    Kiki · {fmtTime(m.createdAt)}
                  </p>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-ink">{m.body}</p>
                </div>
              ) : (
                <div className={`flex items-end gap-2 ${mine ? "justify-end" : ""} ${grouped ? "" : "mt-3"}`}>
                  {!mine && <span className="w-7">{!grouped && <Avatar name={people[m.authorId!]?.name ?? "?"} size={28} />}</span>}
                  <div className={`max-w-[75%] rounded-3xl px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap ${mine ? "rounded-br-lg bg-wine text-white" : "rounded-bl-lg bg-white text-ink shadow-sm"} ${m.pending ? "opacity-60" : ""}`}>
                    {m.body}
                    <span className={`ml-2 align-bottom text-[10px] ${mine ? "text-white/60" : "text-mute"}`}>{m.pending ? "sending" : fmtTime(m.createdAt)}</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        <div ref={bottom} />
      </div>
      <form
        className="flex items-end gap-2 border-t border-line bg-white p-3"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          rows={1}
          placeholder={placeholder}
          aria-label="Message"
          className="field max-h-40 min-h-[48px] flex-1 resize-none"
        />
        <button type="submit" disabled={!draft.trim()} className="btn-wine h-12 !px-5">Send</button>
      </form>
      {error && <p className="bg-white px-4 pb-3 text-sm text-red-700">{error}</p>}
    </>
  );
}
