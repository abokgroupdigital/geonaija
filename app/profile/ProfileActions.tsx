"use client";

import { SignOutButton, useClerk } from "@clerk/nextjs";

export default function ProfileActions() {
  const { openUserProfile } = useClerk();
  return (
    <div className="mt-6 flex flex-wrap gap-3">
      <button type="button" onClick={() => openUserProfile()} className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white">Manage account</button>
      <SignOutButton redirectUrl="/">
        <button type="button" className="rounded-full border border-border bg-white px-5 py-2 text-sm font-semibold text-ink hover:bg-slate-50">Sign out</button>
      </SignOutButton>
    </div>
  );
}
