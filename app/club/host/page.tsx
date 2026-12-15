import type { Metadata } from "next";
import { Suspense } from "react";
import { requireClubMember } from "@/lib/session";
import { HostForm } from "./host-form";

export const metadata: Metadata = { title: "List my home" };

export default function HostPage() {
  return (
    <div className="mx-auto grid max-w-6xl gap-12 px-6 py-12 lg:grid-cols-[0.8fr_1.2fr]">
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <p className="eyebrow">Hosting</p>
        <h1 className="display mt-1 text-5xl">Earn £££ while you travel</h1>
        <p className="mt-5 text-lg leading-relaxed">
          Only club members can see your place. We&apos;ll help you set the price and introduce you to great guests — you
          always get the final say.
        </p>
        <div className="mt-8 space-y-3">
          {[
            ["📸", "Take some nice photos", "Natural light, tidy room, that's it."],
            ["🤝", "We matchmake", "You'll get an intro with context on every guest."],
            ["💷", "Get paid no matter what", "Shortly after move-in, thanks to the Kiki guarantee."],
          ].map(([e, t, d]) => (
            <div key={t} className="flex gap-4 rounded-3xl bg-white p-4">
              <span className="text-2xl">{e}</span>
              <div>
                <p className="font-semibold text-wine">{t}</p>
                <p className="text-sm">{d}</p>
              </div>
            </div>
          ))}
        </div>
      </aside>
      <Suspense fallback={<div className="h-[900px] animate-pulse rounded-3xl bg-white" />}>
        <Gate />
      </Suspense>
    </div>
  );
}

async function Gate() {
  const viewer = await requireClubMember();
  return <HostForm defaultArea={viewer.area} />;
}
