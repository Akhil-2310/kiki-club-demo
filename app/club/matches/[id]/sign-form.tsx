"use client";

import { useActionState, useState } from "react";
import { FormError } from "@/components/form-error";
import { SubmitButton } from "@/components/submit-button";
import { signAgreementAction } from "@/lib/actions";

export function SignForm({ matchId, viewerName }: { matchId: string; viewerName: string }) {
  const [state, action] = useActionState(signAgreementAction, undefined);
  const [sig, setSig] = useState("");
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="matchId" value={matchId} />
      <p className="text-xl font-bold text-wine">Sign the agreement</p>
      <div>
        <label className="label" htmlFor="signature">Type your full name</label>
        <input id="signature" name="signature" value={sig} onChange={(e) => setSig(e.target.value)} placeholder={viewerName} autoComplete="off" className="field !bg-white font-display text-xl font-extrabold text-wine" />
      </div>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="consent" className="mt-0.5 h-4 w-4 accent-wine" />
        I&apos;ve read the sublet agreement and I&apos;m happy to go ahead.
      </label>
      <FormError message={state?.error} />
      <SubmitButton className="btn-wine px-6 py-3" pendingText="Signing…" disabled={!sig.trim()}>Sign agreement</SubmitButton>
    </form>
  );
}
