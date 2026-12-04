import Link from "next/link";
import prisma from "@/lib/prisma";
import { clearGovernorPhotoAction, newsToggleAction, reviewImageAction } from "../actions";
import { Card, btnCls, btnGhostCls } from "../_ui";
import { governorIssues, newsIssues, placeIssues } from "@/lib/verification";

export default async function Verification() {
  const [pendingStates, pendingGov, pendingPlaces, approvedGov, places, drafts, published, engine] = await Promise.all([
    prisma.state.findMany({ where: { imageStatus: "PENDING" }, orderBy: { name: "asc" } }),
    prisma.state.findMany({ where: { governorPhotoStatus: "PENDING" }, orderBy: { name: "asc" } }),
    prisma.place.findMany({ where: { imageStatus: "PENDING" }, include: { state: { select: { name: true } } }, orderBy: { name: "asc" }, take: 100 }),
    prisma.state.findMany({ where: { governorPhotoStatus: "APPROVED" }, orderBy: { name: "asc" } }),
    prisma.place.findMany({ where: { isPublished: true, OR: [{ description: null }, { imageStatus: "APPROVED" }] }, include: { state: { select: { name: true } } }, orderBy: { name: "asc" }, take: 400 }),
    prisma.newsArticle.findMany({ where: { isPublished: false }, orderBy: { createdAt: "desc" }, take: 50 }),
    prisma.newsArticle.findMany({ where: { isPublished: true }, orderBy: { publishedAt: "desc" }, take: 200 }),
    prisma.proposedChange.count({ where: { status: "NEEDS_HUMAN_REVIEW" } }),
  ]);
  const staleGov = approvedGov.map((s) => ({ s, issues: governorIssues(s) })).filter((x) => x.issues.length);
  const placeProblems = places.map((p) => ({ p, issues: placeIssues(p) })).filter((x) => x.issues.length);
  const newsProblems = published.map((n) => ({ n, issues: newsIssues(n) })).filter((x) => x.issues.length);
  const photos = pendingStates.length + pendingGov.length + pendingPlaces.length;
  const total = photos + staleGov.length + drafts.length + engine;
  const review = (kind: string, id: string) => (
    <form action={reviewImageAction} className="flex gap-2 pt-1">
      <input type="hidden" name="kind" value={kind} /><input type="hidden" name="id" value={id} />
      <button name="status" value="APPROVED" className={btnCls}>Approve</button>
      <button name="status" value="REJECTED" className={btnGhostCls}>Reject</button>
    </form>
  );
  const img = (u: string | null) => {
    if (!u) return null;
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={u} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-28 w-full rounded-lg bg-mint object-cover" />;
  };
  const none = <p className="text-muted">All clear.</p>;
  return (
    <div className="space-y-5 text-sm">
      <h1 className="font-display text-xl font-bold text-ink">Content verification</h1>
      <p className="text-muted">Everything that needs a human decision before (or after) it is shown to the public, in one place. <b>{total}</b> item{total === 1 ? "" : "s"} need action; the “worth improving” lists are optional.</p>

      <Card title={`Photos waiting for approval (${photos})`}>
        {photos === 0 ? none : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {pendingGov.map((s) => <div key={`g${s.id}`} className="space-y-1 rounded-xl border border-border p-2">{img(s.governorPhotoUrl)}<p className="font-medium text-ink">{s.name} — governor: {s.governorName}</p><p className="text-xs text-red-700">Check the face really is this person.</p><p className="text-xs text-muted">{[s.governorPhotoLicense, s.governorPhotoCredit].filter(Boolean).join(" · ")}</p>{review("governor", s.id)}</div>)}
            {pendingStates.map((s) => <div key={`s${s.id}`} className="space-y-1 rounded-xl border border-border p-2">{img(s.imageUrl)}<p className="font-medium text-ink">{s.name} — banner</p><p className="text-xs text-muted">{[s.imageLicense, s.imageCredit].filter(Boolean).join(" · ")}</p>{review("state", s.id)}</div>)}
            {pendingPlaces.map((p) => <div key={`p${p.id}`} className="space-y-1 rounded-xl border border-border p-2">{img(p.imageUrl)}<p className="font-medium text-ink">{p.state.name} — {p.name}</p><p className="text-xs text-muted">{[p.imageLicense, p.imageCredit].filter(Boolean).join(" · ")}</p>{review("place", p.id)}</div>)}
          </div>
        )}
      </Card>

      <Card title={`Governor changed — portrait out of date (${staleGov.length})`}>
        {staleGov.length === 0 ? none : (
          <ul className="divide-y divide-border">
            {staleGov.map(({ s, issues }) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div><p className="font-medium text-ink">{s.name} — {s.governorName ?? "no governor"}</p><p className="text-xs text-muted">{issues.join("; ")}</p></div>
                <div className="flex gap-1.5"><Link href={`/admin/states?state=${encodeURIComponent(s.id)}`} className={btnGhostCls}>Fix in States</Link>
                  <form action={clearGovernorPhotoAction}><input type="hidden" name="id" value={s.id} /><button className={btnGhostCls}>Remove portrait</button></form></div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title={`News drafts awaiting publication (${drafts.length})`}>
        {drafts.length === 0 ? none : (
          <ul className="divide-y divide-border">
            {drafts.map((n) => (
              <li key={n.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div className="min-w-0"><p className="truncate font-medium text-ink">{n.title}</p><p className="text-xs text-muted">{n.category} · {n.source || n.sourceUrl ? `source: ${n.source ?? n.sourceUrl}` : "no source named"}</p></div>
                <div className="flex gap-1.5"><Link href={`/admin/news?edit=${n.id}`} className={btnGhostCls}>Review &amp; edit</Link>
                  <form action={newsToggleAction}><input type="hidden" name="id" value={n.id} /><button name="op" value="publish" className={btnCls}>Verify &amp; publish</button></form></div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title={`Data updates needing review (${engine})`}>
        <p>{engine === 0 ? "Nothing waiting." : <>The update engine has {engine} proposed change{engine === 1 ? "" : "s"} waiting. <Link href="/admin/reviews" className="text-primary underline">Open reviews →</Link></>}</p>
      </Card>

      <Card title={`Worth improving: published places (${placeProblems.length})`}>
        {placeProblems.length === 0 ? none : (
          <ul className="divide-y divide-border">
            {placeProblems.slice(0, 60).map(({ p, issues }) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-1.5">
                <span><span className="font-medium text-ink">{p.state.name} — {p.name}</span> <span className="text-xs text-muted">{issues.join("; ")}</span></span>
                <Link href={`/admin/places?state=${encodeURIComponent(p.stateId)}&place=${p.id}`} className={btnGhostCls}>Edit</Link>
              </li>
            ))}
          </ul>
        )}
        {placeProblems.length > 60 && <p className="mt-2 text-xs text-muted">Showing 60 of {placeProblems.length}.</p>}
      </Card>

      <Card title={`Worth improving: published news (${newsProblems.length})`}>
        {newsProblems.length === 0 ? none : (
          <ul className="divide-y divide-border">
            {newsProblems.map(({ n, issues }) => (
              <li key={n.id} className="flex flex-wrap items-center justify-between gap-2 py-1.5">
                <span><span className="font-medium text-ink">{n.title}</span> <span className="text-xs text-muted">{issues.join("; ")}</span></span>
                <Link href={`/admin/news?edit=${n.id}`} className={btnGhostCls}>Edit</Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
