import Link from "next/link";
import MobileBottomNav from "./geonaija/MobileBottomNav";

/** Page frame for the signed-in account pages (bookmarks, profile): top bar, content column, mobile bottom navigation. */
export default function AccountShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-page pb-24 md:pb-10">
      <nav className="flex h-11 items-center justify-between bg-primary px-5 sm:px-8">
        <Link href="/" className="font-display text-base font-bold text-white">
          Geo<span className="text-gold">Naija</span>
        </Link>
        <div className="hidden gap-4 sm:flex">
          <Link href="/" className="text-xs font-medium text-white/70 hover:text-white">Home</Link>
          <Link href="/states" className="text-xs font-medium text-white/70 hover:text-white">States</Link>
          <Link href="/bookmarks" className="text-xs font-medium text-white/70 hover:text-white">Bookmarks</Link>
          <Link href="/profile" className="text-xs font-medium text-white/70 hover:text-white">Profile</Link>
        </div>
      </nav>
      <div className="mx-auto max-w-2xl p-5 sm:p-10">{children}</div>
      <MobileBottomNav />
    </main>
  );
}

/** Shown instead of the page content when nobody is signed in (or accounts are switched off). */
export function SignInPrompt({ what, redirectTo, accountsOn }: { what: string; redirectTo: string; accountsOn: boolean }) {
  return (
    <div className="rounded-xl border border-border bg-white p-6 text-center">
      <h1 className="font-display text-lg font-bold text-ink">{accountsOn ? `Sign in to see ${what}` : "Accounts aren’t enabled yet"}</h1>
      {accountsOn && (
        <div className="mt-4 flex justify-center gap-3">
          <Link href={`/sign-in?redirect_url=${encodeURIComponent(redirectTo)}`} className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white">Sign in</Link>
          <Link href={`/sign-up?redirect_url=${encodeURIComponent(redirectTo)}`} className="rounded-full border border-border px-5 py-2 text-sm font-semibold text-ink">Create account</Link>
        </div>
      )}
      <Link href="/" className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">← Back home</Link>
    </div>
  );
}
