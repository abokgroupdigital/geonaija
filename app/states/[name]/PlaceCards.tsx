"use client";

import { useState } from "react";
import Image from "next/image";
import { isOptimisedHost } from "@/lib/images/hosts";
import { governorPhotoVisible, type GovernorPhotoFields } from "@/lib/images/governor";

export interface PhotoInfo {
  imageUrl: string | null;
  imageCredit: string | null;
  imageLicense: string | null;
  imageSourceUrl: string | null;
  imageStatus: string;
}

export const hasPhoto = (p: PhotoInfo) => p.imageStatus === "APPROVED" && !!p.imageUrl;

/** Photo credit line — required by most free licences, so it is always shown with the photo. */
export function Credit({ p }: { p: PhotoInfo }) {
  const text = [p.imageCredit, p.imageLicense].filter(Boolean).join(" · ");
  return (
    <p className="mt-1 text-[10px] leading-snug text-muted">
      Photo: {p.imageSourceUrl ? <a href={p.imageSourceUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-body">{text || "source"}</a> : text}
    </p>
  );
}

function Pic({ url, alt, sizes, priority = false }: { url: string; alt: string; sizes: string; priority?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null; // blocked / offline / removed image: fall back to the plain tile instead of a broken icon
  return (
    // Unknown hosts are rendered unoptimised so a photo from any https site can never crash the page.
    <Image src={url} alt={alt} fill sizes={sizes} priority={priority} unoptimized={url.endsWith(".svg") || !isOptimisedHost(url)} onError={() => setFailed(true)} className="object-cover" />
  );
}

export function StateBanner({ name, photo }: { name: string; photo: PhotoInfo }) {
  if (!hasPhoto(photo)) return null;
  return (
    <figure className="mx-auto max-w-3xl px-5 pt-5 sm:px-8">
      <div className="relative h-44 w-full overflow-hidden rounded-xl bg-mint sm:h-64">
        <Pic url={photo.imageUrl!} alt={`${name} State`} sizes="(max-width: 768px) 100vw, 768px" priority />
      </div>
      <figcaption><Credit p={photo} /></figcaption>
    </figure>
  );
}

export interface PlaceLike extends PhotoInfo {
  id: string; name: string;
  description?: string | null; location?: string | null; operatingHours?: string | null; admissionFee?: string | null;
  institutionType?: string | null; ownership?: string | null; website?: string | null; established?: number | null;
}

/** One short line of facts an admin has filled in (nothing is shown for empty fields). */
function placeFacts(p: PlaceLike): string {
  return [p.institutionType, p.ownership, p.established ? `est. ${p.established}` : null, p.location, p.operatingHours ? `Open: ${p.operatingHours}` : null, p.admissionFee ? `Fee: ${p.admissionFee}` : null].filter(Boolean).join(" · ");
}

export function PlaceGrid({ places, icon }: { places: PlaceLike[]; icon: string }) {
  return (
    <ul className="mt-2 grid gap-3 sm:grid-cols-2">
      {places.map((p) => (
        <li key={p.id} className="overflow-hidden rounded-lg border border-border bg-white">
          {hasPhoto(p) ? (
            <div className="relative h-32 w-full bg-mint">
              <Pic url={p.imageUrl!} alt={p.name} sizes="(max-width: 640px) 100vw, 360px" />
            </div>
          ) : (
            <div className="flex h-16 items-center justify-center bg-mint text-2xl" aria-hidden="true">{icon}</div>
          )}
          <div className="p-2.5">
            <p className="text-sm font-medium text-ink">{p.name}</p>
            {placeFacts(p) && <p className="mt-0.5 text-[11px] text-muted">{placeFacts(p)}</p>}
            {p.description && <p className="mt-1 line-clamp-3 text-xs text-body">{p.description}</p>}
            {p.website && <a href={p.website} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-[11px] text-primary underline">Website</a>}
            {hasPhoto(p) && <Credit p={p} />}
          </div>
        </li>
      ))}
    </ul>
  );
}

export interface GovernorPhotoInfo extends GovernorPhotoFields {
  governorPhotoCredit: string | null;
  governorPhotoLicense: string | null;
  governorPhotoSourceUrl: string | null;
}

/** Round governor portrait (approved + matching the current governor), otherwise the initial / 👤. */
export function GovernorAvatar({ state }: { state: GovernorPhotoInfo }) {
  const [failed, setFailed] = useState(false);
  const show = governorPhotoVisible(state) && !failed;
  return (
    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-mint text-xl font-semibold text-primary">
      {show ? (
        // Plain <img>: a face crop, loaded straight from its source so no host configuration can break it.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={state.governorPhotoUrl!} alt={`Portrait of ${state.governorName}`} width={64} height={64} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="h-full w-full object-cover" />
      ) : state.governorName ? (
        state.governorName.charAt(0).toUpperCase()
      ) : (
        "👤"
      )}
    </div>
  );
}

export function GovernorCredit({ state }: { state: GovernorPhotoInfo }) {
  if (!governorPhotoVisible(state)) return null;
  const text = [state.governorPhotoCredit, state.governorPhotoLicense].filter(Boolean).join(" · ");
  return (
    <p className="mt-0.5 text-[10px] leading-snug text-muted">
      Photo: {state.governorPhotoSourceUrl ? <a href={state.governorPhotoSourceUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-body">{text || "source"}</a> : text}
    </p>
  );
}
