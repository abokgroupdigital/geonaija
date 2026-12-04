import prisma from "@/lib/prisma";
import { addSourceAction, toggleSourceAction } from "../actions";

export default async function Sources() {
  const sources = await prisma.dataSource.findMany({ orderBy: { name: "asc" } });
  const input = "rounded-lg border border-border px-3 py-1.5 text-sm";
  return (
    <div className="space-y-4">
      <h1 className="font-display text-xl font-bold text-ink">Approved sources</h1>
      <p className="text-sm text-muted">Only sources listed here and marked active are ever fetched. New sources start inactive.</p>
      <div className="overflow-x-auto rounded-xl border border-border bg-white">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-muted"><tr><th className="p-2">Name</th><th>Authority</th><th>Reliability</th><th>Categories</th><th>Last success</th><th /></tr></thead>
          <tbody>{sources.map((s) => (
            <tr key={s.id} className="border-t border-border">
              <td className="p-2"><a href={s.url} className="text-primary hover:underline" rel="noreferrer" target="_blank">{s.name}</a></td>
              <td>{s.authority}</td><td>{s.reliability}</td><td>{s.allowedCategories.join(", ")}</td><td>{s.lastSuccessAt?.toISOString().slice(0, 10) ?? "—"}</td>
              <td><form action={toggleSourceAction}><input type="hidden" name="id" value={s.id} /><button className="text-xs underline">{s.active ? "Deactivate" : "Activate"}</button></form></td>
            </tr>))}
          </tbody>
        </table>
      </div>
      <form action={addSourceAction} className="grid gap-2 rounded-xl border border-border bg-white p-4 sm:grid-cols-2">
        <input name="name" placeholder="Name" required className={input} />
        <input name="url" placeholder="https://…" required className={input} />
        <select name="sourceType" className={input}>{["HTML", "JSON", "API", "RSS", "DOCUMENT", "DATASET"].map((t) => <option key={t}>{t}</option>)}</select>
        <select name="authority" className={input}>{["OFFICIAL_GOVERNMENT", "OFFICIAL_INSTITUTION", "INTERNATIONAL_DATASET", "APPROVED_OTHER"].map((t) => <option key={t}>{t}</option>)}</select>
        <input name="reliability" type="number" step="0.05" min="0" max="1" defaultValue="0.8" className={input} />
        <input name="allowedCategories" placeholder="governors, population, tourism…" className={input} />
        <input name="notes" placeholder="Notes" className={`${input} sm:col-span-2`} />
        <button className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white sm:col-span-2">Add source (inactive)</button>
      </form>
    </div>
  );
}
