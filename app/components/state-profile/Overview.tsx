"use client";

import { useState } from "react";

/** History text, clamped to a few lines with a "Read more" toggle so long histories never crowd the page. */
export default function Overview({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 380;
  return (
    <div>
      <p className={`text-sm leading-relaxed text-body ${open || !long ? "" : "line-clamp-5"}`}>{text}</p>
      {long && <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="mt-2 text-sm font-semibold text-primary hover:underline">{open ? "Show less" : "Read more"}</button>}
    </div>
  );
}
