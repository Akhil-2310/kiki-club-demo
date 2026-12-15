import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireClubMember } from "@/lib/session";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "Your profile" };

export default function ProfilePage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <Suspense fallback={<div className="h-[600px] animate-pulse rounded-3xl bg-white" />}>
        <Profile />
      </Suspense>
    </div>
  );
}

async function Profile() {
  const viewer = await requireClubMember();
  return (
    <>
      <Link href={`/club/members/${viewer.id}`} className="text-sm font-medium text-mute hover:text-wine">← See my profile</Link>
      <h1 className="display mt-4 text-5xl">The real you</h1>
      <p className="mt-4 text-lg leading-relaxed">
        Kiki matches people the way a mutual friend would: where you grew up, where life has taken you, the places you
        go every week. The more you share, the better your intros get.
      </p>
      <ProfileForm
        member={{
          about: viewer.about,
          area: viewer.area,
          occupation: viewer.occupation,
          hometown: viewer.hometown ?? "",
          university: viewer.university ?? "",
          chapters: viewer.chapters,
          spots: viewer.spots.join(", "),
          wishlist: viewer.wishlist.join(", "),
          interests: viewer.interests.join(", "),
        }}
      />
    </>
  );
}
