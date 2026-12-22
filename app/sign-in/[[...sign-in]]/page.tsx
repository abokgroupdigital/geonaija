import Link from "next/link";
import { headers } from "next/headers";
import { isAdminHost } from "@/lib/admin-host";
import { authEnabled } from "@/lib/auth";
import GeoNaijaAuthExperience from "@/app/components/auth/GeoNaijaAuthExperience";

export const metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function SignInPage() {
  const admin = isAdminHost((await headers()).get("host"), process.env.ADMIN_HOST);
  // The page, the admin-host variant and the "not configured" fallback are unchanged; only what is drawn for a configured site is new.
  if (authEnabled()) return <GeoNaijaAuthExperience mode="sign-in" admin={admin} />;
  return (
    <main className="flex min-h-screen items-center justify-center bg-page p-6">
      <div className="max-w-sm rounded-xl border border-border bg-white p-6 text-center">
        <h1 className="font-display text-lg font-bold text-ink">Sign-in isn’t configured yet</h1>
        <p className="mt-2 text-sm text-muted">Set the Clerk keys in the environment to enable accounts. Everything public still works without one.</p>
        <Link href="/" className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">← Back home</Link>
      </div>
    </main>
  );
}
