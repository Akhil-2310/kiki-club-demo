import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DEMO_ACCOUNTS, isDemoMode } from "@/lib/demo";
import { SignInForm } from "./signin-form";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage(props: PageProps<"/signin">) {
  return (
    <div className="mx-auto max-w-md px-6 py-20">
      <h1 className="display text-center text-5xl">Welcome back</h1>
      <p className="mt-3 text-center">Sign in with the email you joined with.</p>
      <Suspense fallback={<div className="card mt-10 h-72 animate-pulse" />}>
        <Form searchParams={props.searchParams} />
      </Suspense>
      <p className="mt-8 text-center text-sm text-mute">
        Not in the club yet?{" "}
        <Link href="/join" className="font-semibold text-wine underline underline-offset-4">See how to join</Link>
      </p>
    </div>
  );
}

async function Form({ searchParams }: { searchParams: PageProps<"/signin">["searchParams"] }) {
  const next = (await searchParams).next;
  return <SignInForm next={typeof next === "string" ? next : undefined} demoAccounts={isDemoMode() ? DEMO_ACCOUNTS : []} />;
}
