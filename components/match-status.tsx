import type { MatchStatus } from "@/lib/types";

const STAGES: { key: MatchStatus; label: string }[] = [
  { key: "requested", label: "Requested" },
  { key: "introduced", label: "Matchmaking" },
  { key: "agreement", label: "Agreement" },
  { key: "payment", label: "Deposit & rent" },
  { key: "confirmed", label: "All set!" },
];

const pill: Record<MatchStatus, string> = {
  requested: "bg-paper text-ink-2",
  introduced: "bg-butter/60 text-wine",
  agreement: "bg-sky text-wine",
  payment: "bg-lilac text-wine",
  confirmed: "bg-olive text-wine",
  declined: "bg-paper text-mute",
};

const label: Record<MatchStatus, string> = {
  requested: "With the Kiki team",
  introduced: "Introduced",
  agreement: "Ready to sign",
  payment: "Awaiting payment",
  confirmed: "Confirmed",
  declined: "Closed",
};

export function StatusPill({ status }: { status: MatchStatus }) {
  return <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${pill[status]}`}>{label[status]}</span>;
}

export function Progress({ status }: { status: MatchStatus }) {
  const current = STAGES.findIndex((s) => s.key === status);
  return (
    <ol className="grid grid-cols-5 gap-1.5">
      {STAGES.map((s, i) => {
        const done = status !== "declined" && (i < current || status === "confirmed");
        const active = status !== "declined" && i === current && status !== "confirmed";
        return (
          <li key={s.key}>
            <div className="h-1.5 overflow-hidden rounded-full bg-line">
              <div className={`h-full rounded-full transition-all duration-700 ${done ? "w-full bg-wine" : active ? "w-1/2 bg-wine-soft" : "w-0"}`} />
            </div>
            <p className={`mt-1.5 text-[11px] leading-tight sm:text-xs ${active ? "font-semibold text-wine" : done ? "text-ink-2" : "text-mute"}`}>{s.label}</p>
          </li>
        );
      })}
    </ol>
  );
}
