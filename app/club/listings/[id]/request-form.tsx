"use client";

import { useActionState, useState } from "react";
import { FormError } from "@/components/form-error";
import { SubmitButton } from "@/components/submit-button";
import { requestMatchAction } from "@/lib/actions";
import { gbp, nightsBetween } from "@/lib/format";
import { MIN_NIGHTS, quote } from "@/lib/pricing";

export function RequestForm(props: { listingId: string; hostFirstName: string; nightlyRate: number; availableFrom: string; availableTo: string }) {
  const [state, action] = useActionState(requestMatchAction, undefined);
  const [start, setStart] = useState(props.availableFrom);
  const [end, setEnd] = useState("");
  const nights = start && end ? nightsBetween(start, end) : 0;
  const q = nights >= MIN_NIGHTS ? quote(props.nightlyRate, nights) : null;

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="listingId" value={props.listingId} />
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="label" htmlFor="startDate">Move in</label>
          <input id="startDate" name="startDate" type="date" required min={props.availableFrom} max={props.availableTo} value={start} onChange={(e) => setStart(e.target.value)} className="field !px-3 text-sm" />
        </div>
        <div>
          <label className="label" htmlFor="endDate">Move out</label>
          <input id="endDate" name="endDate" type="date" required min={start || props.availableFrom} max={props.availableTo} value={end} onChange={(e) => setEnd(e.target.value)} className="field !px-3 text-sm" />
        </div>
      </div>
      {nights > 0 && nights < MIN_NIGHTS && <p className="text-xs text-wine">Stays are at least {MIN_NIGHTS} nights.</p>}
      <div>
        <label className="label" htmlFor="guestNote">Say hi to {props.hostFirstName}</label>
        <textarea id="guestNote" name="guestNote" required rows={4} className="field resize-none text-sm leading-relaxed" placeholder="Who you are, why you're after a place, and what kind of guest you'll be…" />
      </div>
      {q && (
        <dl className="space-y-1.5 rounded-2xl bg-paper p-4 text-sm">
          <div className="flex justify-between"><dt>{gbp(props.nightlyRate)} × {q.nights} nights</dt><dd className="font-semibold text-ink">{gbp(q.rent)}</dd></div>
          <div className="flex justify-between"><dt>Refundable deposit</dt><dd className="font-semibold text-ink">{gbp(q.deposit)}</dd></div>
          <div className="flex justify-between border-t border-line pt-1.5 font-semibold text-wine"><dt>Due when confirmed</dt><dd>{gbp(q.guestDueNow)}</dd></div>
        </dl>
      )}
      <FormError message={state?.error} />
      <SubmitButton className="btn-wine w-full py-3" pendingText="Sending…">Request to stay</SubmitButton>
    </form>
  );
}
