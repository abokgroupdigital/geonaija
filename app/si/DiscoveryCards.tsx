import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Layers, Map as MapIcon, Mountain, University, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { isOptimisedHost } from "@/lib/images/hosts";
import type { HomeCard, HomepageCategory } from "@/lib/si/homepage-assets";

const ICON: Record<HomepageCategory, LucideIcon> = { ATLAS: MapIcon, RESOURCES: Layers, UNIVERSITIES: University, TOURISM: Mountain };

/**
 * "Discover GeoNaija": four equal image cards. The pictures come from the admin dashboard (/admin/si-homepage), never from code.
 * With no picture, the Atlas card shows the real boundary map of Nigeria (built from the project's GeoJSON) and the others a
 * plain forest-green field: nothing is invented. A credit is shown on every photograph.
 */
export default function DiscoveryCards({ cards, onAsk }: { cards: HomeCard[]; onAsk: (prompt: string) => void }) {
  return (
    <section aria-labelledby="discover-h">
      <h2 id="discover-h" className="mb-3 font-editorial text-lg font-semibold text-si-ink">Discover GeoNaija</h2>
      <ul className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => {
          const Icon = ICON[c.category];
          const img = c.image;
          const body: ReactNode = (
            <>
              {img ? (
                <Image src={img.url} alt={img.alt} fill sizes="(max-width: 479px) 100vw, (max-width: 1023px) 50vw, 25vw" unoptimized={img.url.endsWith(".svg") || !isOptimisedHost(img.url)} referrerPolicy="no-referrer" className="-z-20 object-cover transition duration-500 group-hover:scale-[1.03]" />
              ) : (
                <>
                  <span aria-hidden className="absolute inset-0 -z-20 bg-gradient-to-br from-[#0a2a1c] via-si-forest-2 to-[#16543a]" />
                  {c.category === "ATLAS" && <span role="img" aria-label="Map of Nigeria showing its states" className="absolute inset-0 -z-10 opacity-80" style={{ backgroundImage: "url('/brand/nigeria-outline-light.svg')", backgroundRepeat: "no-repeat", backgroundSize: "auto 125%", backgroundPosition: "center 35%" }} />}
                  {c.category !== "ATLAS" && <Icon aria-hidden size={56} strokeWidth={1.2} className="absolute left-1/2 top-[30%] -z-10 -translate-x-1/2 -translate-y-1/2 text-white/20" />}
                </>
              )}
              <span aria-hidden className="absolute inset-0 -z-[5] bg-gradient-to-t from-[#04140c]/95 via-[#04140c]/45 to-transparent" />
              <span className="relative z-10 mt-auto block">
                <span className="block font-editorial text-lg font-semibold">{c.title}</span>
                <span className="mt-1 block text-[13px] leading-5 text-white/85">{c.description}</span>
                <span className="mt-3 flex items-center justify-between">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-si-leaf text-white transition group-hover:translate-x-0.5"><ArrowRight size={15} aria-hidden /></span>
                  {img && (img.credit || img.license) && <span className="max-w-[75%] truncate text-[10px] text-white/65" title={[img.credit, img.license].filter(Boolean).join(" · ")}>Photo: {[img.credit, img.license].filter(Boolean).join(" · ")}</span>}
                </span>
              </span>
            </>
          );
          const cls = "group relative isolate flex h-full min-h-[15rem] w-full flex-col sm:min-h-[18rem] overflow-hidden rounded-2xl p-4 text-left text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-si-emerald";
          return (
            <li key={c.category} className="flex">
              {c.href ? <Link href={c.href} className={cls}>{body}</Link> : <button type="button" onClick={() => c.ask && onAsk(c.ask)} className={cls}>{body}</button>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
