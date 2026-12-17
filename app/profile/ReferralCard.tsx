"use client";

import { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";

export interface ReferralCardProps {
  link: string;
  message: string;
  visits: number;
  joined: number;
  friends: { name: string; joinedOn: string }[];
}

export default function ReferralCard({ link, message, visits, joined, friends }: ReferralCardProps) {
  const [copied, setCopied] = useState(false);
  const [canShare] = useState(() => typeof navigator !== "undefined" && typeof navigator.share === "function");

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      const box = document.createElement("textarea");
      box.value = link;
      box.style.position = "fixed";
      box.style.opacity = "0";
      document.body.appendChild(box);
      box.select();
      try { document.execCommand("copy"); } catch { /* the link is visible and can be copied by hand */ }
      document.body.removeChild(box);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function share() {
    try {
      await navigator.share({ title: "GeoNaija", text: message, url: link });
    } catch {
      /* the person closed the share sheet */
    }
  }

  return (
    <section aria-labelledby="refer-heading" className="mt-6 rounded-xl border border-border bg-white p-5">
      <h2 id="refer-heading" className="font-display text-lg font-bold text-ink">Refer friends</h2>
      <p className="mt-1 text-sm text-body">Share your link. When a friend opens it and creates an account, they appear below.</p>

      <div className="mt-4 flex items-center gap-2 rounded-lg border border-border bg-slate-50 p-2">
        <input readOnly value={link} aria-label="Your referral link" onFocus={(e) => e.currentTarget.select()} className="min-w-0 flex-1 bg-transparent px-2 text-sm text-ink outline-none" />
        <button type="button" onClick={copy} className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-white">
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#16A34A] px-4 py-2 text-xs font-semibold text-white">Share on WhatsApp</a>
        {canShare && (
          <button type="button" onClick={share} className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-xs font-semibold text-ink">
            <Share2 className="h-4 w-4" /> More options
          </button>
        )}
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-lg bg-slate-50 p-3">
          <dt className="text-xs uppercase tracking-wide text-muted">Link visits</dt>
          <dd className="mt-1 text-xl font-bold text-ink">{visits}</dd>
        </div>
        <div className="rounded-lg bg-slate-50 p-3">
          <dt className="text-xs uppercase tracking-wide text-muted">Friends joined</dt>
          <dd className="mt-1 text-xl font-bold text-ink">{joined}</dd>
        </div>
      </dl>

      {friends.length > 0 && (
        <ul className="mt-4 divide-y divide-border text-sm">
          {friends.map((f, i) => (
            <li key={i} className="flex items-center justify-between py-2">
              <span className="font-semibold text-ink">{f.name}</span>
              <span className="text-xs text-muted">{f.joinedOn}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
