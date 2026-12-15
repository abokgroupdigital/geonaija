/** Jump links to the sections this profile actually has (a section with no data is not listed). */
export default function PageNav({ name, items }: { name: string; items: { id: string; label: string }[] }) {
  if (items.length < 3) return null;
  return (
    <nav aria-label={`On this page: ${name}`} className="rounded-2xl bg-mint p-4">
      <p className="font-display text-sm font-bold uppercase tracking-wide text-primary-dark">On this page</p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {items.map((i) => <li key={i.id}><a href={`#${i.id}`} className="inline-block rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-ink shadow-sm hover:text-primary">{i.label}</a></li>)}
      </ul>
    </nav>
  );
}
