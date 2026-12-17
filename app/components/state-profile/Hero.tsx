import Image from "next/image";
import { isOptimisedHost } from "@/lib/images/hosts";
import type { ProfileModel } from "@/lib/state-profile";
import { PhotoCredit } from "./Photo";
import GovernorCard from "./GovernorCard";
import { MapPin } from "./Section";
import BookmarkButton from "../BookmarkButton";

export default function Hero({ p }: { p: ProfileModel }) {
  const h = p.hero;
  return (
    <header className="relative isolate overflow-hidden bg-primary-dark text-white">
      {h ? (
        <Image src={h.url} alt={h.alt} fill priority sizes="100vw" unoptimized={h.url.endsWith(".svg") || !isOptimisedHost(h.url)} referrerPolicy="no-referrer" className="-z-20 object-cover" />
      ) : (
        // No approved photograph yet: a plain forest-green field with the Nigeria outline. Never a stock or generated picture.
        <div className="absolute inset-0 -z-20 bg-gradient-to-br from-primary-dark via-primary to-primary-dark" aria-hidden="true" />
      )}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/80 via-black/55 to-black/30" aria-hidden="true" />
      <div className="mx-auto grid max-w-6xl gap-6 px-5 py-10 sm:py-14 md:grid-cols-[1fr_280px] md:items-center md:gap-10 lg:grid-cols-[1fr_300px]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-white/70">{p.zone} · Nigeria</p>
          <h1 className="mt-2 font-display text-4xl font-extrabold uppercase leading-tight tracking-tight sm:text-6xl">{p.displayName}</h1>
          {p.slogan && <p className="mt-2 font-display text-lg font-semibold text-[#7fd6a0] sm:text-2xl">{p.slogan}</p>}
          <BookmarkButton title={p.displayName} className="mt-4" />
          <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-4 border-t border-white/20 pt-5 text-sm">
            <Fact label="Capital" value={p.capital} icon />
            <Fact label="Established" value={p.created} />
            {p.leader && <Fact label={p.leader.roleLabel} value={p.leader.fullName} />}
          </dl>
          <PhotoCredit photo={h} className="mt-4 !text-white/60 [&_a]:!text-white/80" />
        </div>
        {p.leader && <GovernorCard leader={p.leader} />}
      </div>
    </header>
  );
}

function Fact({ label, value, icon }: { label: string; value: string; icon?: boolean }) {
  return (
    <div>
      <dt className="flex items-center gap-1 text-[11px] uppercase tracking-wide text-white/65">{icon && <MapPin />}{label}</dt>
      <dd className="mt-0.5 text-base font-semibold">{value}</dd>
    </div>
  );
}
