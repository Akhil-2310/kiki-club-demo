"use client";

import { useActionState } from "react";
import { FormError } from "@/components/form-error";
import { SubmitButton } from "@/components/submit-button";
import { updateProfileAction } from "@/lib/actions";
import { LONDON_AREAS } from "@/lib/format";
import type { Chapter } from "@/lib/types";

type Values = { about: string; area: string; occupation: string; hometown: string; university: string; chapters: Chapter[]; spots: string; wishlist: string; interests: string };

export function ProfileForm({ member }: { member: Values }) {
  const [state, action] = useActionState(updateProfileAction, undefined);
  const rows = [0, 1, 2].map((i) => member.chapters[i]);
  return (
    <form action={action} className="mt-10 space-y-8">
      <Section title="Now" hint="The basics people see first.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="What you do" name="occupation" defaultValue={member.occupation} />
          <div>
            <label className="label" htmlFor="area">Where you live in London</label>
            <input id="area" name="area" list="profile-areas" defaultValue={member.area} className="field" />
            <datalist id="profile-areas">{LONDON_AREAS.map((a) => <option key={a} value={a} />)}</datalist>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="about">A little about you</label>
          <textarea id="about" name="about" rows={3} defaultValue={member.about} className="field resize-none leading-relaxed" />
        </div>
      </Section>

      <Section title="Where you're from" hint="Shared roots are the fastest way to feel like friends.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Hometown (suburb, city)" name="hometown" defaultValue={member.hometown} placeholder="Ponsonby, Auckland" />
          <Field label="University" name="university" defaultValue={member.university} placeholder="University of Otago" />
        </div>
      </Section>

      <Section title="Chapters" hint="Places life has taken you. We look for overlaps, like two people in Paris in 2017.">
        <div className="space-y-3">
          {rows.map((c, i) => (
            <div key={i} className="grid grid-cols-[1.4fr_1fr_0.7fr_0.7fr] gap-2">
              <input name={`chapter${i}Place`} defaultValue={c?.place} placeholder="City" className="field" aria-label="City" />
              <select name={`chapter${i}What`} defaultValue={c?.what ?? "lived"} className="field" aria-label="What you did">
                <option value="lived">Lived</option>
                <option value="studied">Studied</option>
                <option value="worked">Worked</option>
                <option value="travelled">Travelled</option>
              </select>
              <input name={`chapter${i}From`} defaultValue={c?.from} placeholder="From" inputMode="numeric" className="field" aria-label="From year" />
              <input name={`chapter${i}To`} defaultValue={c?.to} placeholder="To" inputMode="numeric" className="field" aria-label="To year" />
            </div>
          ))}
        </div>
      </Section>

      <Section title="Your London" hint="Separate with commas.">
        <Field label="Places you're a regular (gyms, run clubs, cafés, teams)" name="spots" defaultValue={member.spots} placeholder="Clapham Common parkrun, Brew Clapham" />
        <Field label="Places you want to try" name="wishlist" defaultValue={member.wishlist} placeholder="Third Space Clapham" />
        <Field label="What you're into" name="interests" defaultValue={member.interests} placeholder="climbing, natural wine, film photography" />
      </Section>

      <FormError message={state?.error} />
      <div className="flex items-center gap-4">
        <SubmitButton className="btn-wine px-6 py-3" pendingText="Saving…">Save profile</SubmitButton>
        {state?.ok && <span className="text-sm font-medium text-wine">Saved ✓ Your intros just got better.</span>}
      </div>
    </form>
  );
}

function Section({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <section className="card space-y-4 p-6">
      <div>
        <h2 className="text-lg font-bold text-wine">{title}</h2>
        <p className="text-sm text-mute">{hint}</p>
      </div>
      {children}
    </section>
  );
}

function Field({ label, name, ...rest }: { label: string; name: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <input id={name} name={name} className="field" {...rest} />
    </div>
  );
}
