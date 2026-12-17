import { randomInt } from "node:crypto";
import prisma from "@/lib/prisma";
import { publicSiteUrl } from "@/lib/admin-host";

/** Friend referrals. Pure helpers are unit-tested in tests/referrals.test.ts. */

// No I, L, O, 0 or 1: a code read out loud or typed from a screenshot cannot be mistaken.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 8;

export const generateReferralCode = (): string => Array.from({ length: CODE_LENGTH }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

/** The code in upper case if it has our shape, otherwise null (ambassador codes and junk are ignored here). */
export function normaliseReferralCode(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const code = value.trim().toUpperCase();
  return /^[A-HJKMNP-Z2-9]{8}$/.test(code) ? code : null;
}

export const referralLink = (code: string, base: string = publicSiteUrl()): string => `${base}/?ref=${code}`;

export const shareMessage = (link: string): string => `Explore all 36 states and the FCT on GeoNaija, and learn with GeoNaija SI. Join me: ${link}`;

/** A friend is shown by first name only (never an email address). */
export function friendLabel(fullName: string | null | undefined): string {
  const first = fullName?.trim().split(/\s+/)[0];
  return first ? first.slice(0, 30) : "New member";
}

/** The member's own code, created on first use. */
export async function getOrCreateReferralCode(profileId: string): Promise<string> {
  const find = () => prisma.referralCode.findUnique({ where: { profileId }, select: { code: true } });
  const existing = await find();
  if (existing) return existing.code;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const row = await prisma.referralCode.create({ data: { profileId, code: generateReferralCode() }, select: { code: true } });
      return row.code;
    } catch {
      const again = await find().catch(() => null); // created at the same moment by another request
      if (again) return again.code;
    }
  }
  throw new Error("Could not create a referral code");
}

/** Called once, when a brand-new member is created: credits the owner of the code in their ?ref= cookie. Never throws. */
export async function recordReferralSignup(newProfileId: string, rawCode: unknown): Promise<void> {
  try {
    const code = normaliseReferralCode(rawCode);
    if (!code) return;
    const owner = await prisma.referralCode.findUnique({ where: { code }, select: { profileId: true } });
    if (!owner || owner.profileId === newProfileId) return;
    await prisma.referralSignup.create({ data: { referrerId: owner.profileId, referredId: newProfileId } });
  } catch {
    /* attribution must never break sign-in (a duplicate or a missing table is simply ignored) */
  }
}

export interface ReferralStats {
  visits: number;
  joined: number;
  recent: { name: string; joinedAt: Date }[];
}

export async function referralStats(profileId: string, code: string): Promise<ReferralStats> {
  const [visits, joined, recent] = await Promise.all([
    prisma.referral.count({ where: { ambassadorCode: code } }),
    prisma.referralSignup.count({ where: { referrerId: profileId } }),
    prisma.referralSignup.findMany({ where: { referrerId: profileId }, orderBy: { createdAt: "desc" }, take: 10, select: { createdAt: true, referred: { select: { fullName: true } } } }),
  ]);
  return { visits, joined, recent: recent.map((r) => ({ name: friendLabel(r.referred.fullName), joinedAt: r.createdAt })) };
}
