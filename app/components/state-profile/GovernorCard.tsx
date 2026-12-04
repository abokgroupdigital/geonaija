import type { ProfileModel } from "@/lib/state-profile";
import Photo, { PhotoCredit } from "./Photo";
import { User } from "./Section";

/** Professional portrait card. With no approved portrait it shows a neutral silhouette, never another person's face. */
export default function GovernorCard({ leader }: { leader: NonNullable<ProfileModel["leader"]> }) {
  return (
    <figure className="mx-auto w-full max-w-[230px] overflow-hidden sm:max-w-[300px] rounded-2xl border-2 border-white/80 bg-white shadow-xl md:mx-0">
      <Photo photo={leader.photo} ratio="portrait" sizes="(max-width: 768px) 300px, 300px" priority className="!rounded-none" fallback={<User />} />
      <figcaption className="bg-primary px-4 py-3 text-center text-white">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-white/80">{leader.honorific}</p>
        <p className="mt-0.5 font-display text-base font-bold uppercase leading-snug">{leader.fullName}</p>
        <p className="mt-0.5 text-xs text-white/85">{leader.subtitle}</p>
      </figcaption>
      {leader.photo && <div className="bg-white px-3 py-1.5"><PhotoCredit photo={leader.photo} /></div>}
    </figure>
  );
}
