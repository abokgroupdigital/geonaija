/**
 * Pure view-model builder for the state profile page. No database or React here, so every rule that decides
 * what a visitor sees (names, labels, which photos count, which sections exist) is unit-tested.
 * One builder serves all 37 profiles: nothing in this file knows about a particular state.
 */
import { isFct } from "@/lib/state-facts";
import { governorPhotoVisible } from "@/lib/images/governor";

export interface PhotoFields {
  imageUrl: string | null;
  imageCredit: string | null;
  imageLicense: string | null;
  imageSourceUrl: string | null;
  imageStatus: string;
  imageAlt?: string | null;
}

/** A photo only counts when a human approved it AND it has an address. */
export const photoApproved = (p: PhotoFields) => p.imageStatus === "APPROVED" && !!p.imageUrl;

export interface ProfilePhoto { url: string; alt: string; credit: string | null; sourceUrl: string | null }

export function toPhoto(p: PhotoFields, fallbackAlt: string): ProfilePhoto | null {
  if (!photoApproved(p)) return null;
  const credit = [p.imageCredit, p.imageLicense].filter(Boolean).join(" · ") || null;
  return { url: p.imageUrl!, alt: p.imageAlt?.trim() || fallbackAlt, credit, sourceUrl: p.imageSourceUrl ?? null };
}

/** What the picture under the contact address shows. The FCT has no Government House: it is run from the FCT Administration headquarters. */
export function houseLabel(stateName: string, capital: string): string {
  return /^federal capital territory$/i.test(stateName.trim()) ? `FCT Administration headquarters, ${capital}` : `Government House, ${capital}`;
}

/** "Kogi" → "Kogi State"; "Federal Capital Territory" stays as it is (never "… Territory State"). */
export function stateDisplayName(name: string): string {
  return isFct(name) || /\bstate$/i.test(name) ? name : `${name} State`;
}

export function titleCase(s: string): string {
  return s.toLowerCase().split("_").filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
}

/** "August 27, 1991" → "27 August 1991". Anything that is not a plain date is shown as stored. */
export function formatCreated(raw: string): string {
  const d = new Date(`${raw} UTC`);
  if (Number.isNaN(d.getTime()) || !/\d{4}/.test(raw)) return raw;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

export interface PlaceRow extends PhotoFields {
  id: string; kind: string; name: string; isPublished?: boolean;
  description?: string | null; location?: string | null; operatingHours?: string | null; admissionFee?: string | null;
  institutionType?: string | null; ownership?: string | null; website?: string | null; established?: number | null;
}

export interface PlaceCard {
  id: string; name: string; location: string | null; description: string | null; facts: string[];
  website: string | null; photo: ProfilePhoto | null;
}

function placeFacts(p: PlaceRow): string[] {
  return [p.institutionType, p.ownership, p.established ? `Est. ${p.established}` : null, p.operatingHours ? `Open: ${p.operatingHours}` : null, p.admissionFee ? `Fee: ${p.admissionFee}` : null].filter((x): x is string => !!x);
}

/**
 * Every name in the state record is always listed (so nothing the state record knows about disappears); a Place row
 * adds its photo and details. Places an admin added (not in the name list) come after; unpublished ones are hidden.
 * Only rows of this state's own list are ever read, so a state can never inherit another state's places.
 */
export function placeCards(names: string[], rows: PlaceRow[], kinds: string[], altFor: (name: string) => string): PlaceCard[] {
  const mine = rows.filter((r) => kinds.includes(r.kind));
  const all = [...new Set([...names, ...mine.filter((r) => r.isPublished !== false).map((r) => r.name)])];
  const out: PlaceCard[] = [];
  for (const name of all) {
    const row = mine.find((r) => r.name === name);
    if (row && row.isPublished === false) continue;
    out.push({
      id: row?.id ?? `${kinds[0]}-${name}`, name,
      location: row?.location ?? null, description: row?.description ?? null,
      facts: row ? placeFacts(row) : [], website: row?.website ?? null,
      photo: row ? toPhoto(row, altFor(name)) : null,
    });
  }
  return out;
}

export interface StateRecord extends PhotoFields {
  name: string; capital: string; geopoliticalZone: string; dateCreated: string; population: number; landAreaKm2: number;
  slogan?: string | null; lgaCount?: number | null; senatorialDistricts?: number | null; officialWebsite?: string | null;
  governmentHousePhotoUrl?: string | null; governmentHousePhotoCredit?: string | null; governmentHousePhotoLicense?: string | null; governmentHousePhotoSourceUrl?: string | null; governmentHousePhotoStatus?: string;
  // Geography & provenance (all optional; see lib/state-geography.ts). `editorialNotes` is admin-only and is never rendered.
  populationYear?: number | null; populationBasis?: string | null; populationSource?: string | null; populationSourceUrl?: string | null; populationVerifiedAt?: string | Date | null;
  landAreaSource?: string | null; landAreaVerifiedAt?: string | Date | null; majorTowns?: string[]; neighbouringStates?: string[]; editorialNotes?: string | null;
  governorName: string | null; governorTitle?: string | null; deputyGovernorName?: string | null; governorParty: string | null;
  governorAssumedOffice: string | Date | null; governorProfile: string | null;
  governorPhotoUrl: string | null; governorPhotoCredit: string | null; governorPhotoLicense: string | null; governorPhotoSourceUrl: string | null;
  governorPhotoStatus: string; governorPhotoFor: string | null;
  history: string | null; tourismOverview: string | null; touristAttractions: string[];
  agricultureOverview: string | null; mainCrops: string[]; investmentOverview: string | null; keySectors: string[];
  infrastructureOverview: string | null; notableInstitutions: string[];
  industries?: string[]; majorRoads?: string[]; airports?: string[]; railways?: string[]; waterways?: string[]; governmentOffices?: string[];
  contactAddress: string | null; contactPhone: string | null; contactEmail: string | null;
  resources: { id: number; name: string; type: string; description: string | null; economicImportance?: string | null; industrialUses?: string | null; locationWithinState: string | null;
    imageUrl: string | null; imageCredit: string | null; imageLicense?: string | null; imageSourceUrl?: string | null; imageAlt?: string | null }[];
  places: PlaceRow[];
}

export interface ProfileModel {
  displayName: string; isFct: boolean; slogan: string | null; capital: string; created: string; zone: string;
  hero: ProfilePhoto | null;
  leader: { roleLabel: string; honorific: string; fullName: string; subtitle: string; party: string | null; since: string | null; photo: ProfilePhoto | null; deputy: string | null } | null;
  facts: { label: string; value: string }[];
  overview: string | null;
  discover: PlaceCard[];
  attractions: PlaceCard[];
  festivals: PlaceCard[];
  industries: PlaceCard[];
  universities: PlaceCard[];
  resources: { id: number; name: string; kind: "Mineral" | "Agricultural" | "Other"; description: string | null; location: string | null; photo: ProfilePhoto | null }[];
  infrastructure: { title: string; items: string[] }[];
  contact: { address: string | null; phone: string | null; email: string | null; website: string | null; offices: string[]; housePhoto: ProfilePhoto | null; houseLabel: string };
}

export function buildProfile(s: StateRecord): ProfileModel {
  const fct = isFct(s.name);
  const displayName = stateDisplayName(s.name);
  const hero = toPhoto(s, `${displayName}: ${s.capital} and the surrounding landscape`);

  let leader: ProfileModel["leader"] = null;
  if (s.governorName) {
    const gp = governorPhotoVisible(s);
    const title = s.governorTitle?.trim();
    leader = {
      roleLabel: fct ? "Minister" : "Governor",
      honorific: fct ? "Honourable Minister" : "His Excellency",
      fullName: title ? `${title} ${s.governorName}` : s.governorName,
      subtitle: fct ? "Minister of the Federal Capital Territory" : `Executive Governor, ${displayName}`,
      party: s.governorParty,
      since: s.governorAssumedOffice ? new Date(s.governorAssumedOffice).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : null,
      photo: gp ? { url: s.governorPhotoUrl!, alt: `Official portrait of ${s.governorName}`, credit: [s.governorPhotoCredit, s.governorPhotoLicense].filter(Boolean).join(" · ") || null, sourceUrl: s.governorPhotoSourceUrl } : null,
      deputy: fct ? null : s.deputyGovernorName ?? null,
    };
  }

  const facts: ProfileModel["facts"] = [
    { label: "Population", value: s.population.toLocaleString("en-NG") },
    { label: "Land area", value: `${s.landAreaKm2.toLocaleString("en-NG")} km²` },
    ...(s.lgaCount ? [{ label: fct ? "Area Councils" : "LGAs", value: String(s.lgaCount) }] : []),
    ...(s.senatorialDistricts ? [{ label: "Senatorial districts", value: String(s.senatorialDistricts) }] : []),
  ];

  const altFor = (kind: string) => (n: string) => `${n}, ${kind} in ${displayName}`;
  const attractions = placeCards(s.touristAttractions, s.places, ["ATTRACTION"], altFor("tourist attraction"));
  const festivals = placeCards([], s.places, ["FESTIVAL"], altFor("cultural festival"));
  const industries = placeCards([], s.places, ["INDUSTRY"], altFor("industrial site"));
  const universities = placeCards(s.notableInstitutions, s.places, ["UNIVERSITY"], altFor("higher institution"));

  // "Discover" strip: only real, approved photos, never filler. Attractions first, then landmark industries and festivals.
  const discover = [...attractions, ...industries, ...festivals].filter((c) => c.photo).slice(0, 5);

  const kindOf = (t: string): "Mineral" | "Agricultural" | "Other" => (t === "MINERAL" ? "Mineral" : t === "AGRICULTURAL" ? "Agricultural" : "Other");
  const resources = s.resources.map((r) => ({
    id: r.id, name: r.name, kind: kindOf(r.type), description: r.description, location: r.locationWithinState,
    photo: toPhoto({ imageUrl: r.imageUrl, imageCredit: r.imageCredit, imageLicense: r.imageLicense ?? null, imageSourceUrl: r.imageSourceUrl ?? null, imageAlt: r.imageAlt, imageStatus: r.imageUrl ? "APPROVED" : "NONE" }, `${r.name} in ${displayName}`),
  }));

  const infra = [
    { title: "Roads", items: s.majorRoads ?? [] }, { title: "Airports", items: s.airports ?? [] }, { title: "Railways", items: s.railways ?? [] },
    { title: "Seaports & inland waterways", items: s.waterways ?? [] },
  ].filter((g) => g.items.length > 0);

  return {
    displayName, isFct: fct, slogan: s.slogan?.trim() || null, capital: s.capital, created: formatCreated(s.dateCreated), zone: titleCase(s.geopoliticalZone),
    hero, leader, facts, overview: s.history, discover, attractions, festivals, industries, universities, resources, infrastructure: infra,
    contact: {
      address: s.contactAddress, phone: s.contactPhone, email: s.contactEmail, website: s.officialWebsite ?? null, offices: s.governmentOffices ?? [],
      // The seat of government. Shown only once a human has approved the photo (same rule as every other photo).
      houseLabel: houseLabel(s.name, s.capital),
      housePhoto: toPhoto({ imageUrl: s.governmentHousePhotoUrl ?? null, imageCredit: s.governmentHousePhotoCredit ?? null, imageLicense: s.governmentHousePhotoLicense ?? null, imageSourceUrl: s.governmentHousePhotoSourceUrl ?? null, imageStatus: s.governmentHousePhotoStatus ?? "NONE" }, houseLabel(s.name, s.capital)),
    },
  };
}
