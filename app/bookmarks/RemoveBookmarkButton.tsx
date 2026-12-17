"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function RemoveBookmarkButton({ path }: { path: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/bookmarks", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path }) });
      if (!response.ok) throw new Error("Could not remove it. Try again.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not remove it. Try again.");
      setBusy(false);
    }
  }

  return (
    <div className="shrink-0 text-right">
      <button type="button" onClick={remove} disabled={busy} className="rounded-full px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50">
        {busy ? "Removing…" : "Remove"}
      </button>
      {error && <p role="alert" className="text-[11px] text-red-600">{error}</p>}
    </div>
  );
}
