import Link from "next/link";
import { authEnabled } from "@/lib/auth";
import GeoNaijaAuthExperience from "@/app/components/auth/GeoNaijaAuthExperience";

export const metadata = { title: "Create account" };
export const dynamic = "force-dynamic";

export default function SignUpPage() {
  if (authEnabled()) return <GeoNaijaAuthExperience mode="sign-up" />;
  return (
    <main className="flex min-h-screen items-center justify-center bg-page p-6">
      <div className="max-w-sm rounded-xl border border-border bg-white p-6 text-center">
        <h1 className="font-display text-lg font-bold text-ink">Accounts aren’t configured yet</h1>
        <Link href="/" className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">← Back home</Link>
      </div>
    </main>
  );
}
