import Link from "next/link";
import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { authEnabled, getCurrentUser } from "@/lib/auth";
import { adminUrl } from "@/lib/admin-host";
import { getOrCreateReferralCode, referralLink, referralStats, shareMessage } from "@/lib/referrals";
import AccountShell, { SignInPrompt } from "../components/AccountShell";
import ProfileActions from "./ProfileActions";
import ReferralCard, { type ReferralCardProps } from "./ReferralCard";

export const metadata: Metadata = { title: "Profile", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const titleCase = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();
const dateFormat = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lagos" });

async function loadReferral(profileId: string): Promise<ReferralCardProps | null> {
  try {
    const code = await getOrCreateReferralCode(profileId);
    const stats = await referralStats(profileId, code);
    const link = referralLink(code);
    return { link, message: shareMessage(link), visits: stats.visits, joined: stats.joined, friends: stats.recent.map((r) => ({ name: r.name, joinedOn: dateFormat.format(r.joinedAt) })) };
  } catch (error) {
    console.error("Profile: referral data unavailable:", error);
    return null;
  }
}

export default async function ProfilePage() {
  const user = await getCurrentUser().catch(() => null);
  if (!user) {
    return <AccountShell><SignInPrompt what="your profile" redirectTo="/profile" accountsOn={authEnabled()} /></AccountShell>;
  }

  const profile = await prisma.profile.findUnique({ where: { id: user.id }, select: { fullName: true, email: true, avatarUrl: true, role: true, createdAt: true } }).catch(() => null);
  const bookmarkCount = await prisma.bookmark.count({ where: { profileId: user.id } }).catch(() => null);
  const referral = await loadReferral(user.id);

  const email = profile?.email ?? user.email;
  const name = profile?.fullName?.trim() || email.split("@")[0];
  const role = titleCase(String(profile?.role ?? user.role));
  const since = profile?.createdAt ? dateFormat.format(profile.createdAt) : null;

  return (
    <AccountShell>
      <div className="flex items-center gap-4">
        {profile?.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={profile.avatarUrl} alt="" referrerPolicy="no-referrer" className="h-16 w-16 rounded-full object-cover" />
        ) : (
          <span aria-hidden="true" className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-2xl font-bold text-white">{name.charAt(0).toUpperCase()}</span>
        )}
        <div className="min-w-0">
          <h1 className="truncate font-display text-2xl font-bold text-ink">{name}</h1>
          <p className="truncate text-sm text-muted">{email}</p>
        </div>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-xl border border-border bg-white p-4">
          <dt className="text-xs uppercase tracking-wide text-muted">Account type</dt>
          <dd className="mt-1 font-semibold text-ink">{role}</dd>
        </div>
        <div className="rounded-xl border border-border bg-white p-4">
          <dt className="text-xs uppercase tracking-wide text-muted">Member since</dt>
          <dd className="mt-1 font-semibold text-ink">{since ?? "—"}</dd>
        </div>
      </dl>

      {referral ? (
        <ReferralCard {...referral} />
      ) : (
        <p className="mt-6 rounded-xl border border-border bg-white p-4 text-sm text-body">Referrals are not available right now. Please try again soon.</p>
      )}

      <ul className="mt-4 space-y-2 text-sm">
        <li>
          <Link href="/bookmarks" className="flex items-center justify-between rounded-xl border border-border bg-white p-4 font-semibold text-ink hover:bg-slate-50">
            <span>Bookmarks</span>
            <span className="text-muted">{bookmarkCount ?? "—"}</span>
          </Link>
        </li>
        <li>
          <Link href="/si" className="flex items-center justify-between rounded-xl border border-border bg-white p-4 font-semibold text-ink hover:bg-slate-50">
            <span>GeoNaija SI</span>
            <span aria-hidden="true" className="text-muted">→</span>
          </Link>
        </li>
        {user.role === "ADMIN" && (
          <li>
            <a href={adminUrl("/admin")} className="flex items-center justify-between rounded-xl border border-border bg-white p-4 font-semibold text-ink hover:bg-slate-50">
              <span>Admin dashboard</span>
              <span aria-hidden="true" className="text-muted">→</span>
            </a>
          </li>
        )}
      </ul>

      <ProfileActions />
    </AccountShell>
  );
}
