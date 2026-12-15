import type { HydratedMatch } from "@/lib/db";
import { fmtDate, gbp, nightsBetween } from "@/lib/format";
import { quote } from "@/lib/pricing";
import type { Signature } from "@/lib/types";
import { SignForm } from "./sign-form";

/** Prototype sublet agreement — the wording must come from Kiki's real legal template. */
export function Agreement({ m, viewerName, isGuest }: { m: HydratedMatch; viewerName: string; isGuest: boolean }) {
  const q = quote(m.listing.nightlyRate, nightsBetween(m.startDate, m.endDate));
  const mySig = isGuest ? m.guestSignature : m.hostSignature;

  const clauses: [string, string][] = [
    ["The parties", `${m.host.name} (the “Host”) and ${m.guest.name} (the “Guest”), with Kiki Club (“Kiki”) handling payments and support.`],
    ["The place", `${m.listing.title}, ${m.listing.area}, London — ${m.listing.type === "room" ? "a private room in a shared home" : "the whole home"}, furnished as listed.`],
    ["Dates", `Move in ${fmtDate(m.startDate)}, move out ${fmtDate(m.endDate)} (${q.nights} nights).`],
    ["Rent & deposit", `The Guest pays Kiki ${gbp(q.rent)} in rent and a ${gbp(q.deposit)} refundable deposit upfront. Kiki pays the Host shortly after move-in, less Kiki's fee, whether or not anything goes wrong.`],
    ["House notes", m.listing.houseNotes || "The Guest will treat the home with care and respect any flatmates."],
    ["If something goes wrong", "Tell the Kiki team straight away. Kiki will help resolve it and, under the Kiki guarantee, cover costs beyond the deposit."],
  ];

  return (
    <article className="card overflow-hidden">
      <header className="flex items-center justify-between bg-sky/50 px-7 py-5">
        <div>
          <p className="text-sm font-semibold text-wine-soft">Kiki sublet agreement</p>
          <p className="text-xl font-bold text-wine">{m.listing.area} · {fmtDate(m.startDate)}</p>
        </div>
        <span className="font-mono text-xs text-mute">KIKI-{m.id.slice(2).toUpperCase()}</span>
      </header>
      <ol className="space-y-5 px-7 py-7">
        {clauses.map(([title, body], i) => (
          <li key={title} className="flex gap-4">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-paper text-xs font-bold text-wine">{i + 1}</span>
            <div>
              <p className="font-semibold text-ink">{title}</p>
              <p className="mt-0.5 text-[15px] leading-relaxed">{body}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="grid gap-px bg-line sm:grid-cols-2">
        <SigBlock role="Host" name={m.host.name} sig={m.hostSignature} />
        <SigBlock role="Guest" name={m.guest.name} sig={m.guestSignature} />
      </div>
      {m.status === "agreement" && !mySig && (
        <div className="bg-paper px-7 py-7"><SignForm matchId={m.id} viewerName={viewerName} /></div>
      )}
      {m.status === "agreement" && mySig && (
        <p className="bg-paper px-7 py-5 text-sm text-mute">You signed on {fmtDate(mySig.at)}. Waiting for the other side to sign.</p>
      )}
    </article>
  );
}

function SigBlock({ role, name, sig }: { role: string; name: string; sig?: Signature | null }) {
  return (
    <div className="bg-white px-7 py-5">
      <p className="text-xs font-semibold text-mute">{role}</p>
      <p className={`mt-2 h-9 font-display text-2xl font-extrabold ${sig ? "text-wine" : "text-line"}`}>{sig ? sig.name : "—"}</p>
      <p className="mt-1 border-t border-line pt-2 text-xs text-mute">{name}{sig ? ` · ${fmtDate(sig.at)}` : " · not signed yet"}</p>
    </div>
  );
}
