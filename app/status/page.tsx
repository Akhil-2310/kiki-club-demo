import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { firstName } from "@/lib/format";
import { getViewer } from "@/lib/session";

export const metadata: Metadata = { title: "Your application" };

export default function StatusPage() {
  return (
    <div className="mx-auto max-w-xl px-6 py-20">
      <Suspense fallback={<div className="h-80 animate-pulse rounded-3xl bg-white" />}>
        <Status />
      </Suspense>
    </div>
  );
}

async function Status() {
  const viewer = await getViewer();
  if (!viewer) redirect("/join");
  if (viewer.status === "approved") redirect("/club");
  const declined = viewer.status === "declined";

  return (
    <div className="rise text-center">
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-butter/50 text-4xl">{declined ? "💌" : "⏳"}</div>
      <h1 className="display mt-8 text-5xl leading-tight">
        {declined ? `Not this time, ${firstName(viewer.name)}` : `Thanks, ${firstName(viewer.name)}!`}
      </h1>
      <p className="mx-auto mt-5 max-w-md text-lg leading-relaxed">
        {declined
          ? "We keep the club small so everyone's vouched for. The best way back in is an invite code from a friend who's a member."
          : "Your application is with the Kiki team. We read every single one and will get back to you within a few days."}
      </p>

      {!declined && (
        <ol className="card mx-auto mt-10 max-w-sm divide-y divide-line text-left">
          {[["Application sent", true], ["The team gets to know you", false], ["Welcome to the club!", false]].map(([label, done], i) => (
            <li key={String(label)} className="flex items-center gap-4 px-6 py-4">
              <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${done ? "bg-wine text-white" : "bg-paper text-mute"}`}>
                {done ? "✓" : i + 1}
              </span>
              <span className={done ? "font-medium text-ink" : "text-mute"}>{label}</span>
            </li>
          ))}
        </ol>
      )}

      <p className="mt-10 text-sm">
        Know someone in the club? An invite code gets you in straight away —{" "}
        <Link href="/join#code" className="font-semibold text-wine underline underline-offset-4">enter it here</Link>.
      </p>
      <p className="mt-6 text-xs text-mute">
        Demo: approve yourself from the <Link href="/kiki" className="underline">Kiki team desk</Link>.
      </p>
    </div>
  );
}
