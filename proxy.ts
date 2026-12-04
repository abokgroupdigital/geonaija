import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { clerkMiddleware } from "@clerk/nextjs/server";
import { publicSiteUrl, routeByHost } from "@/lib/admin-host";

const clerkEnabled = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY);
const REF = /^[A-Za-z0-9_-]{3,40}$/;

/** Ambassador referral: remember ?ref=CODE for 30 days. (Counted by /api/referral, not here.) */
function withReferral(req: NextRequest, res: NextResponse) {
  const ref = req.nextUrl.searchParams.get("ref");
  if (ref && REF.test(ref)) {
    res.cookies.set("geonaija_ref", ref, { maxAge: 60 * 60 * 24 * 30, path: "/", sameSite: "lax", secure: true });
  }
  return res;
}

const withClerk = clerkMiddleware(async (_auth, req) => withReferral(req, NextResponse.next()));

// Authorisation is enforced inside route handlers / server actions (requireAdmin, apiUser);
// the proxy only makes Clerk's session available and never *replaces* those checks.
export default function proxy(req: NextRequest, ev: NextFetchEvent) {
  // Admin lives on its own address when ADMIN_HOST is set (see lib/admin-host.ts).
  const route = routeByHost({
    host: req.headers.get("host") ?? req.nextUrl.host,
    pathname: req.nextUrl.pathname, search: req.nextUrl.search, protocol: req.nextUrl.protocol,
    adminHost: process.env.ADMIN_HOST, siteUrl: publicSiteUrl(),
  });
  if (route.kind === "redirect") return NextResponse.redirect(route.url, 307);
  return clerkEnabled ? withClerk(req, ev) : withReferral(req, NextResponse.next());
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|json|png|jpg|jpeg|webp|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest|txt|xml)).*)",
    "/(api|trpc)(.*)",
  ],
};
