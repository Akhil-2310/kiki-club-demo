"use client";

import { useActionState } from "react";
import { FormError } from "@/components/form-error";
import { SubmitButton } from "@/components/submit-button";
import { leaveReviewAction } from "@/lib/actions";

const HIGHLIGHTS = ["Left it spotless", "Plants thriving", "Great communication", "Left a gift", "Local tips", "Great with flatmates", "Would host again", "Beautiful home"];

export function ReviewForm({ matchId, otherName }: { matchId: string; otherName: string }) {
  const [state, action] = useActionState(leaveReviewAction, undefined);
  return (
    <form action={action} className="card space-y-4 p-6">
      <input type="hidden" name="matchId" value={matchId} />
      <div>
        <p className="text-xl font-bold text-wine">Sign {otherName}&apos;s guest book</p>
        <p className="text-sm text-mute">Kiki quotes these in future intros, so the club knows who looks after a home.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {HIGHLIGHTS.map((h) => (
          <label key={h} className="cursor-pointer">
            <input type="checkbox" name="highlights" value={h} className="peer sr-only" />
            <span className="chip !px-3 !py-1.5 !text-sm peer-checked:!bg-wine peer-checked:!text-white">{h}</span>
          </label>
        ))}
      </div>
      <textarea name="body" rows={3} className="field resize-none leading-relaxed" placeholder={`A sentence or two about ${otherName}…`} />
      <FormError message={state?.error} />
      <SubmitButton className="btn-wine" pendingText="Signing…">Sign the guest book</SubmitButton>
    </form>
  );
}
