"use client";

import { useActionState, useState, useTransition } from "react";
import { FormError } from "@/components/form-error";
import { ProfileFields } from "@/components/profile-fields";
import { SubmitButton } from "@/components/submit-button";
import { joinWithCodeAction, lookupInviteAction } from "@/lib/actions";

export function CodeForm({ initialCode }: { initialCode: string }) {
  const [code, setCode] = useState(initialCode.toUpperCase());
  const [voucher, setVoucher] = useState<string>();
  const [lookupError, setLookupError] = useState<string>();
  const [checking, startCheck] = useTransition();
  const [state, action] = useActionState(joinWithCodeAction, undefined);

  function check() {
    setLookupError(undefined);
    startCheck(async () => {
      const res = await lookupInviteAction(code);
      if (res.ok) setVoucher(res.voucher);
      else setLookupError("Hmm, that code doesn't match anyone in the club. Double-check with your friend?");
    });
  }

  if (!voucher) {
    return (
      <div className="mt-6">
        <label className="label" htmlFor="code">Invite code</label>
        <div className="flex gap-2">
          <input
            id="code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === "Enter" && code && check()}
            placeholder="e.g. SAM-K1K1"
            className="field font-mono tracking-wider uppercase"
            autoComplete="off"
          />
          <button type="button" onClick={check} disabled={!code || checking} className="btn-wine shrink-0">
            {checking ? "Checking…" : "Continue"}
          </button>
        </div>
        <div className="mt-3"><FormError message={lookupError} /></div>
        <p className="mt-2 text-xs text-mute">Demo code: SAM-K1K1</p>
      </div>
    );
  }

  return (
    <form action={action} className="rise mt-6 space-y-5">
      <input type="hidden" name="code" value={code} />
      <div className="flex items-center gap-3 rounded-2xl bg-olive/60 px-4 py-3 text-sm text-wine">
        <span className="text-xl">🎉</span>
        <span><b>{voucher}</b> vouched for you — welcome! Just a few details and you&apos;re in.</span>
      </div>
      <ProfileFields />
      <FormError message={state?.error} />
      <SubmitButton className="btn-wine w-full py-3" pendingText="Letting you in…">Join the club</SubmitButton>
    </form>
  );
}
