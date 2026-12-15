"use client";

import { useActionState, useState } from "react";
import { FormError } from "@/components/form-error";
import { SubmitButton } from "@/components/submit-button";
import { addConnectionAction } from "@/lib/actions";

const KINDS = [
  ["friend", "Friends"],
  ["flatmate", "Flatmates"],
  ["uni", "Uni"],
  ["colleague", "Work"],
  ["teammate", "Teammates"],
  ["family", "Family"],
] as const;

export function KnowForm({ memberId, firstName }: { memberId: string; firstName: string }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(addConnectionAction, undefined);
  if (state?.ok) return null;
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn-ghost">
        I know {firstName}
      </button>
    );
  }
  return (
    <form action={action} className="card w-full space-y-4 p-5 sm:w-[360px]">
      <input type="hidden" name="memberId" value={memberId} />
      <p className="font-semibold text-ink">How do you know {firstName}?</p>
      <div className="flex flex-wrap gap-2">
        {KINDS.map(([value, label], i) => (
          <label key={value} className="cursor-pointer">
            <input type="radio" name="kind" value={value} defaultChecked={i === 0} className="peer sr-only" />
            <span className="chip !px-3 !py-1.5 !text-sm peer-checked:!bg-wine peer-checked:!text-white">{label}</span>
          </label>
        ))}
      </div>
      <input name="how" className="field" placeholder="e.g. Same netball team in Clapham" maxLength={120} />
      <p className="text-xs text-mute">This helps Kiki show people how they&apos;re connected. Only add people you actually know.</p>
      <FormError message={state?.error} />
      <div className="flex gap-2">
        <SubmitButton className="btn-wine" pendingText="Saving…">Add to my circle</SubmitButton>
        <button type="button" onClick={() => setOpen(false)} className="btn-ghost">Cancel</button>
      </div>
    </form>
  );
}
