"use client";

import { useActionState, useState } from "react";
import { FormError } from "@/components/form-error";
import { SubmitButton } from "@/components/submit-button";
import { createListingAction } from "@/lib/actions";
import { LONDON_AREAS, gbp } from "@/lib/format";
import { suggestedNightly } from "@/lib/pricing";
import type { ListingType } from "@/lib/types";

const AMENITIES = ["Wifi", "Double bed", "Ensuite", "Desk", "Washing machine", "Dishwasher", "Garden", "Roof terrace", "Bathtub", "Shared kitchen", "Pet in home", "Bike storage"];

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-line pt-8 first:border-t-0 first:pt-0">
      <h2 className="mb-5 flex items-center gap-3 text-xl font-bold text-wine">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-sky text-sm">{n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export function HostForm({ defaultArea }: { defaultArea: string }) {
  const [state, action] = useActionState(createListingAction, undefined);
  const [type, setType] = useState<ListingType>("room");
  const [rent, setRent] = useState("");
  const [nightly, setNightly] = useState("");
  const suggestion = Number(rent) > 0 ? suggestedNightly(Number(rent)) : null;

  return (
    <form action={action} className="card space-y-8 p-7 sm:p-9">
      <Section n={1} title="Your place">
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-2">
            {(["room", "home"] as const).map((t) => (
              <label key={t} className="cursor-pointer">
                <input type="radio" name="type" value={t} checked={type === t} onChange={() => setType(t)} className="peer sr-only" />
                <div className="rounded-2xl border-2 border-transparent bg-paper p-4 transition peer-checked:border-wine peer-checked:bg-white">
                  <p className="font-display text-lg font-extrabold text-wine"><span className="mr-1.5">{t === "room" ? "🛏️" : "🏠"}</span>{t === "room" ? "A room" : "Whole home"}</p>
                  <p className="text-xs text-mute">{t === "room" ? "Your room in a flatshare" : "The guest has the place to themselves"}</p>
                </div>
              </label>
            ))}
          </div>
          <div>
            <label className="label" htmlFor="title">Give it a title *</label>
            <input id="title" name="title" required className="field" placeholder={type === "room" ? "e.g. Sunny double room by the park" : "e.g. Garden flat near the Common"} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label" htmlFor="area">Area *</label>
              <input id="area" name="area" required list="host-areas" defaultValue={defaultArea} className="field" />
              <datalist id="host-areas">{LONDON_AREAS.map((a) => <option key={a} value={a} />)}</datalist>
            </div>
            <div>
              <label className="label" htmlFor="bedrooms">Bedrooms</label>
              <input id="bedrooms" name="bedrooms" type="number" min={1} max={6} defaultValue={1} className="field" />
            </div>
            {type === "room" && (
              <div>
                <label className="label" htmlFor="flatmates">Flatmates staying</label>
                <input id="flatmates" name="flatmates" type="number" min={0} max={10} defaultValue={2} className="field" />
              </div>
            )}
          </div>
        </div>
      </Section>

      <Section n={2} title="Dates & price">
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="availableFrom">I&apos;m away from *</label>
              <input id="availableFrom" name="availableFrom" type="date" required className="field" />
            </div>
            <div>
              <label className="label" htmlFor="availableTo">Until *</label>
              <input id="availableTo" name="availableTo" type="date" required className="field" />
            </div>
          </div>
          <div className="rounded-3xl bg-paper p-5">
            <p className="text-sm font-semibold text-wine">Not sure what to charge? We&apos;ll help.</p>
            <div className="mt-3 grid items-end gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="rent">Your monthly rent (for your room or place)</label>
                <input id="rent" type="number" min={0} step={50} value={rent} onChange={(e) => setRent(e.target.value)} className="field !bg-white" placeholder="£1,100" />
              </div>
              {suggestion ? (
                <button type="button" onClick={() => setNightly(String(suggestion))} className="btn-ghost justify-between !px-4 text-left">
                  <span className="text-sm">Suggested <b className="text-wine">{gbp(suggestion)}/night</b></span>
                  <span className="text-xs text-mute">Use →</span>
                </button>
              ) : (
                <p className="pb-3 text-xs text-mute">Enter your rent to see what most members charge.</p>
              )}
            </div>
          </div>
          <div className="max-w-xs">
            <label className="label" htmlFor="nightlyRate">Price per night *</label>
            <div className="relative">
              <span className="absolute top-1/2 left-4 -translate-y-1/2 font-semibold text-mute">£</span>
              <input id="nightlyRate" name="nightlyRate" type="number" min={10} required value={nightly} onChange={(e) => setNightly(e.target.value)} className="field !pl-8" />
            </div>
          </div>
        </div>
      </Section>

      <Section n={3} title="Describe it">
        <div className="space-y-5">
          <div>
            <label className="label" htmlFor="description">What&apos;s it like? *</label>
            <textarea id="description" name="description" required rows={4} className="field resize-none leading-relaxed" placeholder="The light, the flatmates, the best coffee nearby…" />
          </div>
          <div>
            <label className="label" htmlFor="houseNotes">House notes</label>
            <textarea id="houseNotes" name="houseNotes" rows={2} className="field resize-none leading-relaxed" placeholder="Bin day, plant watering, the door that sticks…" />
          </div>
          <div>
            <p className="label">What&apos;s included</p>
            <div className="flex flex-wrap gap-2">
              {AMENITIES.map((a) => (
                <label key={a} className="cursor-pointer">
                  <input type="checkbox" name="amenities" value={a} className="peer sr-only" />
                  <span className="inline-block rounded-full bg-paper px-3.5 py-1.5 text-sm font-medium transition peer-checked:bg-wine peer-checked:text-white">{a}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </Section>

      <Section n={4} title="Photos">
        <label className="label" htmlFor="photos">Image links, one per line</label>
        <textarea id="photos" name="photos" rows={3} className="field resize-none font-mono text-xs" placeholder="https://images.unsplash.com/photo-…" />
        <p className="mt-2 text-xs text-mute">Prototype: Unsplash links only — leave empty for placeholder photos. Real photo upload comes next.</p>
      </Section>

      <div className="space-y-4 border-t border-line pt-8">
        <FormError message={state?.error} />
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs text-mute">Only club members will see this.</p>
          <SubmitButton className="btn-wine px-6 py-3" pendingText="Publishing…">Publish my place</SubmitButton>
        </div>
      </div>
    </form>
  );
}
