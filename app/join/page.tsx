import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CodeForm } from "./code-form";

export const metadata: Metadata = { title: "How to join" };

export default function JoinPage(props: PageProps<"/join">) {
  return (
    <>
      <section className="relative overflow-hidden bg-wine px-6 py-20 text-center text-white sm:py-28">
        <Blob className="-top-24 -right-24" />
        <Blob className="-bottom-32 -left-28 rotate-90" />
        <h1 className="relative font-display text-5xl font-extrabold sm:text-6xl">Want to join the club?</h1>
        <p className="relative mx-auto mt-5 max-w-lg text-lg text-white/85">
          Everyone in Kiki has been vouched for by a friend or by our team — that&apos;s what keeps it feeling like
          one big friend group.
        </p>
      </section>

      <section className="relative z-10 mx-auto -mt-12 grid max-w-5xl gap-6 px-6 md:grid-cols-2">
        <div id="code" className="card relative p-8">
          <span className="chip !bg-butter/50 !text-wine">Fastest way in</span>
          <h2 className="display mt-4 text-3xl">Got an invite code?</h2>
          <p className="mt-2 text-[15px] leading-relaxed">
            Know someone in the club? Ask them for their invite code — it gets you straight in. No mutuals? Check our
            Instagram, you might be surprised.
          </p>
          <Suspense fallback={<div className="mt-6 h-28 animate-pulse rounded-2xl bg-paper" />}>
            <CodeFromParams searchParams={props.searchParams} />
          </Suspense>
        </div>

        <div className="card p-8">
          <span className="chip !bg-sky !text-wine">No code? No stress</span>
          <h2 className="display mt-4 text-3xl">Apply to join</h2>
          <p className="mt-2 text-[15px] leading-relaxed">
            Don&apos;t know anyone yet? Tell us about yourself. Kiki is built on trust, so we want to get to know you
            like a friend would. There&apos;s a waitlist, so make it stand out — a short video or a few slides go a
            long way.
          </p>
          <ul className="mt-5 space-y-2 text-sm">
            {["Takes about 3 minutes", "A real person on the team reads every one", "We'll let you know within a few days"].map((t) => (
              <li key={t} className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-olive text-[11px] text-wine">✓</span>
                {t}
              </li>
            ))}
          </ul>
          <Link href="/apply" className="btn-wine mt-7">Apply now →</Link>
        </div>
      </section>
    </>
  );
}

async function CodeFromParams({ searchParams }: { searchParams: PageProps<"/join">["searchParams"] }) {
  const code = (await searchParams).code;
  return <CodeForm initialCode={typeof code === "string" ? code : ""} />;
}

function Blob({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={`pointer-events-none absolute h-72 w-72 text-wine-soft/50 ${className}`} aria-hidden>
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="26"
        strokeLinecap="round"
        d="M40 110c0-40 30-70 62-70s58 26 58 56-24 50-52 50c-20 0-34-14-34-32s14-28 30-28"
      />
    </svg>
  );
}
