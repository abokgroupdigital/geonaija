"use client";

import { useEffect, useRef, useState } from "react";
import type { ImageBlock } from "@/lib/si/blocks";

/** Verified, credited pictures. Every figure shows caption + credit + licence + a link to the source page. */
export default function ImageGallery({ images }: { images: ImageBlock[] }) {
  const [broken, setBroken] = useState<Set<string>>(new Set());
  const [loaded, setLoaded] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<ImageBlock | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const shown = images.filter((i) => !broken.has(i.url));
  if (shown.length === 0) return null;

  return (
    <>
      <div className="my-3 grid grid-cols-1 gap-3 sm:grid-cols-2" role="list" aria-label="Pictures related to this answer">
        {shown.map((im) => (
          <figure key={im.url} role="listitem" className="overflow-hidden rounded-xl border border-si-line bg-si-surface">
            <button type="button" onClick={() => setOpen(im)} className="relative block aspect-[4/3] w-full bg-si-line" aria-label={`Enlarge: ${im.alt}`}>
              {!loaded.has(im.url) && <span className="absolute inset-0 animate-pulse bg-si-line" aria-hidden />}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={im.thumbUrl ?? im.url} alt={im.alt} loading="lazy" decoding="async" referrerPolicy="no-referrer"
                onLoad={() => setLoaded((s) => new Set(s).add(im.url))}
                onError={() => setBroken((s) => new Set(s).add(im.url))}
                className="h-full w-full object-cover"
              />
            </button>
            <figcaption className="p-2.5 text-xs leading-5 text-si-muted">
              <span className="block font-medium text-si-body">{im.caption}</span>
              <Credit im={im} />
            </figcaption>
          </figure>
        ))}
      </div>

      <dialog ref={dialog} onClose={() => setOpen(null)} onClick={(e) => { if (e.target === dialog.current) setOpen(null); }} aria-label="Enlarged picture"
        className="m-auto max-h-[92dvh] w-[min(92vw,960px)] rounded-xl bg-si-surface p-0 backdrop:bg-black/70">
        {open && (
          <div className="flex max-h-[92dvh] flex-col">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={open.url} alt={open.alt} referrerPolicy="no-referrer" className="max-h-[70dvh] w-full bg-black object-contain" />
            <div className="p-3 text-sm">
              <p className="font-medium text-si-ink">{open.caption}</p>
              <p className="mt-1 text-xs text-si-muted"><Credit im={open} /></p>
              <button type="button" onClick={() => setOpen(null)} className="mt-3 rounded-lg bg-si-emerald px-4 py-2 text-sm font-semibold text-white">Close</button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}

function Credit({ im }: { im: ImageBlock }) {
  return (
    <span className="block">
      {im.credit} · {im.license}
      {im.sourceUrl && <> · <a href={im.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-si-emerald underline">Source</a></>}
    </span>
  );
}
