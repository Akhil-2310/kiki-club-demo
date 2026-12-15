"use client";

import { useActionState } from "react";
import { FormError } from "@/components/form-error";
import { ProfileFields } from "@/components/profile-fields";
import { SubmitButton } from "@/components/submit-button";
import { applyAction } from "@/lib/actions";

export function ApplyForm() {
  const [state, action] = useActionState(applyAction, undefined);
  return (
    <form action={action} className="card mt-10 space-y-8 p-7 sm:p-9">
      <section>
        <h2 className="display mb-5 text-2xl">About you</h2>
        <ProfileFields />
      </section>
      <section className="space-y-5 border-t border-line pt-8">
        <h2 className="display text-2xl">Make it stand out</h2>
        <div>
          <label className="label" htmlFor="about">Tell us about yourself — like you would a new friend</label>
          <textarea
            id="about"
            name="about"
            required
            rows={6}
            className="field resize-none leading-relaxed"
            placeholder="Where you're from, how long you've been in London, what you get up to on weekends, and what kind of guest or host you'd be…"
          />
        </div>
        <div>
          <label className="label" htmlFor="applicationLink">Link to a video, slides or anything fun <span className="text-mute">(optional)</span></label>
          <input id="applicationLink" name="applicationLink" type="url" className="field" placeholder="https://" />
          <p className="mt-1.5 text-xs text-mute">The best applications we get are a 30-second video or a few slides. Totally optional, very effective.</p>
        </div>
      </section>
      <div className="space-y-4">
        <FormError message={state?.error} />
        <SubmitButton className="btn-wine w-full py-3" pendingText="Sending…">Send my application</SubmitButton>
      </div>
    </form>
  );
}
