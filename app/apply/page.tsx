import type { Metadata } from "next";
import Link from "next/link";
import { ApplyForm } from "./apply-form";

export const metadata: Metadata = { title: "Apply to join" };

export default function ApplyPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-14">
      <Link href="/join" className="text-sm font-medium text-mute hover:text-wine">← How to join</Link>
      <h1 className="display mt-6 text-5xl">Apply to join</h1>
      <p className="mt-4 text-lg leading-relaxed">
        Tell us who you are and what brought you to London. Have an invite code instead?{" "}
        <Link href="/join#code" className="font-semibold text-wine underline underline-offset-4">Use it here</Link>.
      </p>
      <ApplyForm />
    </div>
  );
}
