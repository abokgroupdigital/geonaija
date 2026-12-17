"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Bookmark } from "lucide-react";

type Status = "loading" | "signedOut" | "off" | "on" | "unavailable";

/** Save / unsave the page the visitor is on. Signed-out visitors are sent to sign in and brought back. */
export default function BookmarkButton({ title, className = "" }: { title: string; className?: string }) {
  const pathname = usePathname();
  const [status, setStatus] = useState<Status>("loading");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let alive = true;
    fetch(`/api/bookmarks?path=${encodeURIComponent(pathname)}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { signedIn?: boolean; bookmarked?: boolean; error?: string }) => {
        if (!alive) return;
        setStatus(!d.signedIn ? "signedOut" : d.error ? "unavailable" : d.bookmarked ? "on" : "off");
      })
      .catch(() => { if (alive) setStatus("unavailable"); });
    return () => { alive = false; };
  }, [pathname]);

  async function toggle() {
    if (status === "signedOut") {
      window.location.href = `/sign-in?redirect_url=${encodeURIComponent(pathname)}`;
      return;
    }
    if (busy || (status !== "on" && status !== "off")) return;
    setBusy(true);
    setMessage("");
    try {
      const saved = status === "on";
      const response = await fetch("/api/bookmarks", {
        method: saved ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: pathname, title }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not update your bookmark.");
      setStatus(saved ? "off" : "on");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not update your bookmark.");
    } finally {
      setBusy(false);
    }
  }

  if (status === "unavailable") return null;
  const on = status === "on";

  return (
    <div className={className}>
      <button
        type="button"
        onClick={toggle}
        disabled={busy || status === "loading"}
        aria-pressed={on}
        className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] disabled:opacity-60 ${on ? "border-[#16A34A] bg-[#16A34A] text-white" : "border-white/40 bg-white/10 text-white hover:bg-white/20"}`}
      >
        <Bookmark className="h-4 w-4" fill={on ? "currentColor" : "none"} strokeWidth={2} />
        {on ? "Bookmarked" : status === "signedOut" ? "Sign in to bookmark" : "Bookmark"}
      </button>
      {message && <p role="alert" className="mt-2 text-xs text-red-200">{message}</p>}
    </div>
  );
}
