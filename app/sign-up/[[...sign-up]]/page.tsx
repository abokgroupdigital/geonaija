import { SignUp } from "@clerk/nextjs";
import Link from "next/link";
import { authEnabled } from "@/lib/auth";

export const metadata = { title: "Create account" };
export const dynamic = "force-dynamic";

export default function SignUpPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-page p-6">
      {authEnabled() ? (
        <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" fallbackRedirectUrl="/profile" />
      ) : (
        <div className="max-w-sm rounded-xl border border-border bg-white p-6 text-center">
          <h1 className="font-display text-lg font-bold text-ink">Accounts aren’t configured yet</h1>
          <Link href="/" className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">← Back home</Link>
        </div>
      )}
    </main>
  );
}
