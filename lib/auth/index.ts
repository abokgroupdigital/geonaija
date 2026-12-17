import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { adminUrl, publicSiteUrl } from "@/lib/admin-host";
import type { UserRole } from "@/generated/prisma/client";

export const authEnabled = () => Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY);

export interface CurrentUser {
  id: string; // Profile.id
  clerkId: string;
  email: string;
  role: UserRole;
}

const adminEmails = () => (process.env.ADMIN_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);

/** Returns the signed-in user's Profile (created on first sight), or null. Never throws when auth is off. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  if (!authEnabled()) return null;
  const { auth, currentUser } = await import("@clerk/nextjs/server");
  const { userId } = await auth();
  if (!userId) return null;

  const existing = await prisma.profile.findUnique({ where: { clerkId: userId } });
  if (existing) return { id: existing.id, clerkId: userId, email: existing.email, role: existing.role };

  const cu = await currentUser();
  const primary = cu?.primaryEmailAddress;
  const email = primary?.emailAddress?.toLowerCase();
  if (!cu || !email) return null;
  // Bootstrap admins by env allow-list — only when Clerk reports the email as verified.
  const isAdmin = primary?.verification?.status === "verified" && adminEmails().includes(email);
  const created = await prisma.profile.upsert({
    where: { clerkId: userId },
    update: {},
    create: { clerkId: userId, email, fullName: [cu.firstName, cu.lastName].filter(Boolean).join(" ") || null, avatarUrl: cu.imageUrl, role: isAdmin ? "ADMIN" : "STUDENT" },
  });
  // A brand-new member who arrived through a friend's ?ref= link is credited to that friend. Never blocks sign-in.
  try {
    const { cookies } = await import("next/headers");
    const ref = (await cookies()).get("geonaija_ref")?.value;
    if (ref) {
      const { recordReferralSignup } = await import("@/lib/referrals");
      await recordReferralSignup(created.id, ref);
    }
  } catch { /* attribution is best-effort */ }
  return { id: created.id, clerkId: userId, email: created.email, role: created.role };
}

export async function requireUser(): Promise<CurrentUser> {
  const u = await getCurrentUser();
  if (!u) redirect("/sign-in");
  return u;
}

/** Fails closed: with auth disabled, or for any non-admin, the admin area is unreachable. */
export async function requireAdmin(): Promise<CurrentUser> {
  const u = await getCurrentUser();
  if (!u) redirect(adminUrl("/sign-in?redirect_url=%2Fadmin"));
  // A signed-in non-admin goes to the public site (an absolute address when admin has its own host, so it cannot loop).
  if (u.role !== "ADMIN") redirect(process.env.ADMIN_HOST ? publicSiteUrl() : "/");
  return u;
}

/** For route handlers: returns the user or null (caller sends 401/403 JSON). */
export async function apiUser(): Promise<CurrentUser | null> {
  try { return await getCurrentUser(); } catch { return null; }
}
