import Link from "next/link";
import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { authEnabled, getCurrentUser } from "@/lib/auth";
import { MAX_BOOKMARKS } from "@/lib/bookmarks";
import AccountShell, { SignInPrompt } from "../components/AccountShell";
import RemoveBookmarkButton from "./RemoveBookmarkButton";

export const metadata: Metadata = { title: "Bookmarks", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function BookmarksPage() {
  const user = await getCurrentUser().catch(() => null);
  if (!user) {
    return <AccountShell><SignInPrompt what="your bookmarks" redirectTo="/bookmarks" accountsOn={authEnabled()} /></AccountShell>;
  }

  let rows: { path: string; title: string; createdAt: Date }[] | null = null;
  try {
    rows = await prisma.bookmark.findMany({ where: { profileId: user.id }, orderBy: { createdAt: "desc" }, take: MAX_BOOKMARKS, select: { path: true, title: true, createdAt: true } });
  } catch (error) {
    console.error("Bookmarks page: database error:", error);
  }

  return (
    <AccountShell>
      <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">Your bookmarks</h1>
      {rows === null ? (
        <p className="mt-4 rounded-xl border border-border bg-white p-5 text-sm text-body">Bookmarks are not available right now. Please try again soon.</p>
      ) : rows.length === 0 ? (
        <div className="mt-4 rounded-xl border border-border bg-white p-6 text-center">
          <p className="text-sm text-body">You have not saved any pages yet. Open a state page and tap Bookmark.</p>
          <Link href="/states" className="mt-4 inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white">Browse states</Link>
        </div>
      ) : (
        <ul className="mt-4 space-y-2">
          {rows.map((b) => (
            <li key={b.path} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-white p-4">
              <Link href={b.path} className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-ink">{b.title}</span>
                <span className="block truncate text-xs text-muted">{b.path}</span>
              </Link>
              <RemoveBookmarkButton path={b.path} />
            </li>
          ))}
        </ul>
      )}
    </AccountShell>
  );
}
