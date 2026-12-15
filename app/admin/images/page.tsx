import prisma from "@/lib/prisma";
import { reviewImageAction } from "../actions";
import { houseLabel } from "@/lib/state-profile";

export default async function ImageReview() {
  const governors = await prisma.state.findMany({ where: { governorPhotoStatus: "PENDING" }, orderBy: { name: "asc" } });
  const houses = await prisma.state.findMany({ where: { governmentHousePhotoStatus: "PENDING" }, orderBy: { name: "asc" } });
  const [states, places] = await Promise.all([
    prisma.state.findMany({ where: { imageStatus: "PENDING" }, orderBy: { name: "asc" } }),
    prisma.place.findMany({ where: { imageStatus: "PENDING" }, include: { state: true }, orderBy: [{ state: { name: "asc" } }, { name: "asc" }], take: 100 }),
  ]);
  const items = [
    ...governors.map((s) => ({ kind: "governor" as const, id: s.id, title: `${s.name} — governor: ${s.governorName} ⚠ verify the face`, url: s.governorPhotoUrl, credit: s.governorPhotoCredit, license: s.governorPhotoLicense, source: s.governorPhotoSourceUrl })),
    ...houses.map((s) => ({ kind: "governmentHouse" as const, id: s.id, title: `${s.name}: ${houseLabel(s.name, s.capital)} ⚠ check it is the right building`, url: s.governmentHousePhotoUrl, credit: s.governmentHousePhotoCredit, license: s.governmentHousePhotoLicense, source: s.governmentHousePhotoSourceUrl })),
    ...states.map((s) => ({ kind: "state" as const, id: s.id, title: `${s.name} — state banner`, url: s.imageUrl, credit: s.imageCredit, license: s.imageLicense, source: s.imageSourceUrl })),
    ...places.map((p) => ({ kind: "place" as const, id: p.id, title: `${p.state.name} — ${p.name} (${p.kind.toLowerCase()})`, url: p.imageUrl, credit: p.imageCredit, license: p.imageLicense, source: p.imageSourceUrl })),
  ];
  return (
    <div className="space-y-4 text-sm">
      <h1 className="font-display text-xl font-bold text-ink">Photos waiting for approval ({items.length})</h1>
      <p className="text-muted">Check that each photo really shows the named place before approving. Nothing appears on the site until approved. Proposals come from <code>npm run images:fetch</code>.</p>
      {items.length === 0 && <p className="text-muted">Nothing pending.</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((i) => (
          <article key={`${i.kind}${i.id}`} className="overflow-hidden rounded-xl border border-border bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {i.url && <img src={i.url} alt={i.title} loading="lazy" className="h-44 w-full object-cover" />}
            <div className="space-y-1 p-3">
              <p className="font-medium text-ink">{i.title}</p>
              <p className="text-xs text-muted">{i.license} · {i.credit}</p>
              {i.source && <a href={i.source} target="_blank" rel="noopener noreferrer" className="text-xs text-primary underline">Source page</a>}
              <form action={reviewImageAction} className="flex gap-2 pt-1">
                <input type="hidden" name="kind" value={i.kind} /><input type="hidden" name="id" value={i.id} />
                <button name="status" value="APPROVED" className="rounded-lg bg-primary px-3 py-1 font-semibold text-white">Approve</button>
                <button name="status" value="REJECTED" className="rounded-lg border border-border px-3 py-1 font-semibold text-ink">Reject</button>
              </form>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
