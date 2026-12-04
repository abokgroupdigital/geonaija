"use client";

import { useState } from "react";

/** News photo from any https host (or /images). Hides itself if it fails to load, so a dead link never shows a broken icon. */
export default function NewsImage({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} className={className} />;
}
