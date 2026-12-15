"use client";

import Link from "next/link";
import { useState } from "react";
import { gbp } from "@/lib/format";
import { earnings } from "@/lib/pricing";

export function KikiMath({ cta = "/join" }: { cta?: string }) {
  const [rent, setRent] = useState(1200);
  const [weeks, setWeeks] = useState(3);
  const total = earnings(rent, weeks);

  return (
    <div className="rounded-[28px] bg-white p-5 text-ink shadow-2xl shadow-black/20 sm:p-6">
      <label className="block rounded-2xl bg-paper px-4 py-3">
        <span className="text-xs font-medium text-mute">My monthly rent</span>
        <span className="flex items-center gap-1 font-display text-2xl font-extrabold text-ink">
          £
          <input
            type="number"
            min={0}
            step={50}
            value={rent || ""}
            onChange={(e) => setRent(Number(e.target.value))}
            className="w-full bg-transparent outline-none"
            aria-label="Monthly rent in pounds"
          />
        </span>
      </label>
      <label className="mt-3 block rounded-2xl bg-paper px-4 py-3">
        <span className="text-xs font-medium text-mute">I&apos;m away for</span>
        <span className="flex items-center gap-2 font-display text-2xl font-extrabold text-ink">
          <input
            type="number"
            min={1}
            max={52}
            value={weeks || ""}
            onChange={(e) => setWeeks(Number(e.target.value))}
            className="w-14 bg-transparent outline-none"
            aria-label="Weeks away"
          />
          <span className="text-lg">weeks</span>
        </span>
      </label>
      <input type="range" min={1} max={12} value={Math.min(weeks, 12)} onChange={(e) => setWeeks(Number(e.target.value))} className="mt-4 w-full accent-wine" aria-hidden />
      <div className="mt-4 flex items-end justify-between px-1">
        <span className="text-sm text-mute">You&apos;d earn about</span>
        <span key={total} className="rise font-display text-5xl font-black text-wine">{gbp(total)}</span>
      </div>
      <Link href={cta} className="btn-wine mt-5 w-full py-3">Start hosting</Link>
    </div>
  );
}
