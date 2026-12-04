"use client";

import { useState } from "react";
import Image from "next/image";
import { isOptimisedHost } from "@/lib/images/hosts";
import type { ProfilePhoto } from "@/lib/state-profile";

/** Aspect-ratio frames used everywhere so cards never differ in size. */
export const RATIO = { card: "aspect-[4/3]", wide: "aspect-[16/9]", portrait: "aspect-[4/5]" } as const;

/**
 * One rounded, fixed-ratio image frame. If the photo is missing or fails to load (blocked, removed, offline)
 * the frame shows `fallback` instead of a broken icon, so a card keeps its size and the page never looks broken.
 * Remote hosts render unoptimised on purpose (see lib/images/hosts.ts); local /images files go through next/image.
 */
export default function Photo({ photo, ratio = "card", sizes, priority = false, fallback, className = "" }: {
  photo: ProfilePhoto | null; ratio?: keyof typeof RATIO; sizes: string; priority?: boolean; fallback: React.ReactNode; className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const ok = photo && !failed;
  return (
    <div className={`relative w-full overflow-hidden rounded-xl bg-mint ${RATIO[ratio]} ${className}`}>
      {ok ? (
        <Image src={photo.url} alt={photo.alt} fill sizes={sizes} priority={priority} unoptimized={photo.url.endsWith(".svg") || !isOptimisedHost(photo.url)} referrerPolicy="no-referrer" onError={() => setFailed(true)} className="object-cover" />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center text-primary/60" role="img" aria-label="No photograph available yet">{fallback}</div>
      )}
    </div>
  );
}

/** Photo credit line: shown whenever a photo is shown (most free licences require it). */
export function PhotoCredit({ photo, className = "", plain = false }: { photo: ProfilePhoto | null; className?: string; plain?: boolean }) {
  if (!photo || (!photo.credit && !photo.sourceUrl)) return null;
  const text = photo.credit ?? "source";
  return (
    <p className={`text-[10px] leading-snug text-muted ${className}`}>
      Photo: {photo.sourceUrl && !plain ? <a href={photo.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-body">{text}</a> : text}
    </p>
  );
}
