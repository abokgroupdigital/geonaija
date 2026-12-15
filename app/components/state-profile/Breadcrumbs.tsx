import Link from "next/link";

/** Visible breadcrumb trail (the same trail is in the page's structured data). The current page is text, not a link. */
export default function Breadcrumbs({ name }: { name: string }) {
  return (
    <nav aria-label="Breadcrumb" className="border-b border-border bg-white">
      <ol className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-2 gap-y-1 px-5 py-2.5 text-xs text-muted">
        <li><Link href="/" className="hover:text-primary hover:underline">Home</Link></li>
        <li aria-hidden="true">›</li>
        <li><Link href="/states" className="hover:text-primary hover:underline">States</Link></li>
        <li aria-hidden="true">›</li>
        <li aria-current="page" className="font-medium text-ink">{name}</li>
      </ol>
    </nav>
  );
}
