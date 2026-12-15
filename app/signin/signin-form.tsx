"use client";

import { useActionState } from "react";
import { FormError } from "@/components/form-error";
import { SubmitButton } from "@/components/submit-button";
import { demoSignInAction, signInAction } from "@/lib/actions";

type DemoAccount = { email: string; name: string; flag: string; role: string; story: string };

export function SignInForm({ next, demoAccounts }: { next?: string; demoAccounts: readonly DemoAccount[] }) {
  const [state, action] = useActionState(signInAction, undefined);
  return (
    <>
      <div className="card mt-10 p-8">
        <form action={action} className="space-y-4">
          {next && <input type="hidden" name="next" value={next} />}
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" name="email" type="email" required autoComplete="email" className="field" />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input id="password" name="password" type="password" required autoComplete="current-password" className="field" />
          </div>
          <FormError message={state?.error} />
          <SubmitButton className="btn-wine w-full py-3" pendingText="Signing in…">Sign in</SubmitButton>
        </form>
      </div>

      {demoAccounts.length > 0 && (
        <div className="mt-6 rounded-3xl border-2 border-dashed border-wine/20 p-6">
          <p className="text-sm font-semibold text-wine">Demo accounts</p>
          <p className="mt-1 text-xs text-mute">One click signs you in as a demo member. All the data is made up.</p>
          <ul className="mt-4 space-y-2">
            {demoAccounts.map((a) => (
              <li key={a.email}>
                <form action={demoSignInAction}>
                  <input type="hidden" name="email" value={a.email} />
                  <SubmitButton className="flex w-full items-center gap-3 rounded-2xl bg-white px-4 py-3 text-left shadow-sm transition hover:shadow-md" pendingText="Opening the door…">
                    <span className="text-xl">{a.flag}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-ink">{a.name} <span className="font-normal text-mute">· {a.role}</span></span>
                      <span className="block truncate text-xs text-mute">{a.email} · {a.story}</span>
                    </span>
                    <span className="text-sm font-semibold text-wine">→</span>
                  </SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
