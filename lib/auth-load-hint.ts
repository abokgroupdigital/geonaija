/**
 * What to tell someone when Clerk's sign-in form never appears. Clerk draws the form in the browser, so when its script cannot start
 * (production keys on localhost, a blocked or unreachable Clerk address, an ad blocker, no connection) the page used to stay blank.
 * Pure, so the wording and the diagnosis are tested without a browser. Never contains a key: only whether it is a live or test key.
 */
export interface AuthLoadHint { cause: "local-live-keys" | "unreachable"; title: string; visitor: string; owner: string[] }

export function authLoadHint(opts: { hostname: string; publishableKey?: string; what?: string }): AuthLoadHint {
  const what = opts.what ?? "sign-in";
  const Title = what.charAt(0).toUpperCase() + what.slice(1);
  const host = opts.hostname.toLowerCase();
  const local = host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host.endsWith(".localhost");
  const live = (opts.publishableKey ?? "").trim().startsWith("pk_live_");
  if (local && live) {
    return {
      cause: "local-live-keys",
      title: `${Title} can’t start on this computer`,
      visitor: "This copy of the site is running on your own computer with Clerk’s production keys, which Clerk only allows on geonaija.com.",
      owner: [
        "In .env.local use your Clerk Development keys (NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_…, CLERK_SECRET_KEY=sk_test_…), or leave both empty to run without sign-in.",
        "Keep the live keys (pk_live_ / sk_live_) only in Vercel → Environment Variables (Production).",
        "Stop and restart npm run dev after changing .env files.",
      ],
    };
  }
  return {
    cause: "unreachable",
    title: `${Title} didn’t load`,
    visitor: `The ${what} form could not be loaded. Check your internet connection, turn off any ad or privacy blocker for this site, then reload the page.`,
    owner: [
      "Open the browser’s developer tools → Network and look for a failed request to clerk.<your domain> (or *.clerk.accounts.dev).",
      "Clerk dashboard → Domains: every DNS record for your production instance must show as verified.",
      "Vercel → Environment Variables (Production): NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY must both be set, from the same Clerk instance, then redeploy (NEXT_PUBLIC_ values are fixed at build time).",
    ],
  };
}
