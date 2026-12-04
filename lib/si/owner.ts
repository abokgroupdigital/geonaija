import { cookies } from "next/headers";
import { apiUser } from "@/lib/auth";
import { ANON_COOKIE, claimAnonymous, isAnonId, newAnonId, ownerKeyFor } from "./conversations";

export interface Owner { ownerKey: string | null; userId: string | null; signedIn: boolean }

/**
 * Who is asking? Signed-in user → "u:<id>" (and any anonymous conversations from this browser are moved over).
 * Otherwise the anonymous cookie. `create` = mint the cookie if absent (only when the person is about to save something);
 * read-only calls return ownerKey null for a browser that has never saved anything.
 */
export async function resolveOwner(opts: { create?: boolean } = {}): Promise<Owner> {
  const user = await apiUser();
  const jar = await cookies();
  const existing = jar.get(ANON_COOKIE)?.value;
  const anonId = isAnonId(existing) ? existing : null;

  if (user) {
    if (anonId) {
      try { await claimAnonymous(anonId, user.id); jar.delete(ANON_COOKIE); } catch (e) { console.warn("claimAnonymous failed", e instanceof Error ? e.message : e); }
    }
    return { ownerKey: ownerKeyFor(user.id, null), userId: user.id, signedIn: true };
  }
  let id = anonId;
  if (!id && opts.create) {
    id = newAnonId();
    jar.set(ANON_COOKIE, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
  }
  return { ownerKey: ownerKeyFor(null, id), userId: null, signedIn: false };
}
