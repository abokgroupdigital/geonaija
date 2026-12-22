"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { authLoadHint } from "@/lib/auth-load-hint";

const GIVE_UP_AFTER_MS = 7000;

/**
 * Wraps Clerk's <SignIn/> / <SignUp/>. Clerk draws those in the browser after its own script loads, and when that script cannot start they
 * render nothing, which used to leave a blank white page. Here the visitor always sees something: a loading line at once, and after a few
 * seconds, if no form has appeared, a plain explanation of what to do. It never touches the form itself and disappears the moment Clerk is ready.
 */
export default function AuthFrame({ what, children }: { what: string; children: ReactNode }) {
  const { isLoaded } = useAuth();
  const box = useRef<HTMLDivElement>(null);
  const [formShown, setFormShown] = useState(false);
  const [gaveUp, setGaveUp] = useState(false);

  useEffect(() => {
    const started = Date.now();
    const tick = setInterval(() => {
      // Ready = Clerk reports loaded, or its form is already in the page (so a wrong guess about `isLoaded` can never hide a working form).
      if (box.current?.querySelector('[class^="cl-"], [class*=" cl-"]')) setFormShown(true); // Clerk's own class names all start with "cl-"
      if (Date.now() - started > GIVE_UP_AFTER_MS) setGaveUp(true);
    }, 400);
    return () => clearInterval(tick);
  }, []);

  const ready = isLoaded || formShown;
  const hint = gaveUp && !ready ? authLoadHint({ hostname: window.location.hostname, publishableKey: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY, what }) : null;

  return (
    <div ref={box} className="flex w-full flex-col items-center gap-4">
      {children}
      {!ready && !hint && <p role="status" className="text-sm text-muted">Loading {what}…</p>}
      {hint && (
        <div role="alert" className="max-w-md rounded-xl border border-border bg-white p-6 text-center shadow-sm">
          <h2 className="font-display text-lg font-bold text-ink">{hint.title}</h2>
          <p className="mt-2 text-sm text-body">{hint.visitor}</p>
          <div className="mt-4 flex justify-center gap-3">
            <button type="button" onClick={() => window.location.reload()} className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white">Reload</button>
            <Link href="/" className="rounded-full border border-border px-5 py-2 text-sm font-semibold text-ink">Home</Link>
          </div>
          <details open={hint.cause === "local-live-keys"} className="mt-4 text-left text-xs text-muted">
            <summary className="cursor-pointer font-semibold text-ink">If you run this site</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5">{hint.owner.map((o) => <li key={o}>{o}</li>)}</ul>
          </details>
        </div>
      )}
      <noscript><p className="text-sm text-body">JavaScript is needed to {what}. Please turn it on and reload.</p></noscript>
    </div>
  );
}
