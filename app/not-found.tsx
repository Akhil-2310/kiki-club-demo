import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-6 py-28 text-center">
      <p className="text-6xl">🗝️</p>
      <h1 className="display mt-6 text-5xl">This door&apos;s locked</h1>
      <p className="mt-4 text-lg">The page moved, or it was never here.</p>
      <Link href="/" className="btn-wine mt-8">Back home</Link>
    </div>
  );
}
