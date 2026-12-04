"use server";

import { z } from "zod";
import prisma from "../lib/prisma";
import { buildQuizQuestions, type QuizQuestion } from "../lib/games/quiz";

// Public reads are cached in lib/public-data.ts. Everything exported from this "use server" file is a callable
// endpoint, so it only delegates to those read-only helpers and validates anything that writes.
import { getStateByIdCached, getStateByNameCached, getStatesLiteCached, getStateBannersCached, getAllResourcesCached } from "../lib/public-data";

export async function getStateDetails(iso: string) {
  if (typeof iso !== "string" || iso.length > 20) return null;
  return getStateByIdCached(iso);
}
/** Approved state banner photos for the /states cards. Never throws. */
export async function getStateBanners() { return getStateBannersCached(); }
export async function getAllStatesLite() { return getStatesLiteCached(); }
export async function getStateDetailsByName(name: string) { return getStateByNameCached(name); }
export async function getAllResources() { return getAllResourcesCached(); }
export type { QuizQuestion };

export async function getQuizQuestions(count: number = 10): Promise<QuizQuestion[]> {
  const states = await prisma.state.findMany({
    select: { id: true, name: true, capital: true, geopoliticalZone: true, dateCreated: true, governorName: true, resources: { select: { name: true } } },
  });
  return buildQuizQuestions(states, count);
}

const ContactSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(200),
  subject: z.string().trim().min(1).max(200),
  message: z.string().trim().min(1).max(5000),
});

export async function submitContactMessage(data: { name: string; email: string; subject: string; message: string }) {
  // This is a public endpoint: validate and bound every field before it reaches the database.
  const parsed = ContactSchema.safeParse(data);
  if (!parsed.success) return { success: false, message: "Please check your name, a valid email, a subject and a message (max 5,000 characters)." };
  try {
    await prisma.contactMessage.create({ data: parsed.data });
    return { success: true };
  } catch (e) {
    console.error("Contact message not saved:", e);
    return { success: false, message: "We could not save your message right now. Please try again shortly." };
  }
}
