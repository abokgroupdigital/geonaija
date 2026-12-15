export type PlaceKindName = "ATTRACTION" | "FESTIVAL" | "INDUSTRY" | "UNIVERSITY";

export interface PlaceSeed {
  kind: PlaceKindName;
  name: string;
  location?: string;
  description?: string;
  institutionType?: "University" | "Polytechnic" | "College of Education" | "School" | "Other";
  ownership?: "Federal" | "State" | "Private";
  website?: string;
  established?: number;
}

/**
 * Verified, state-specific profile content, one file per state (prisma/state-profiles/<state>.ts).
 * RULES: only facts checked against an official or reliable source; leave a field out rather than guess it;
 * never put photo addresses here (photos go through the admin dashboard or the reviewed Commons pipeline).
 */
export interface StateProfileSeed {
  stateName: string; // exactly as stored in the database
  slogan?: string;
  governorTitle?: string;
  deputyGovernorName?: string;
  officialWebsite?: string;
  governmentOffices?: string[];
  majorRoads?: string[];
  airports?: string[];
  railways?: string[];
  waterways?: string[];
  /** Names added to the state's attraction / institution lists (existing names are kept, never removed). */
  touristAttractions?: string[];
  notableInstitutions?: string[];
  places: PlaceSeed[];
  /** Governor corrections. The name is only changed while the database still holds `governorNameWas` (an admin's later edit is never overwritten). */
  governor?: { name: string; was?: string; title?: string; party?: string; assumedOffice?: string /* YYYY-MM-DD */ };
  /** Towns that matter in everyday use. Not the same as LGA headquarters: a town may sit inside an LGA whose seat is elsewhere. */
  majorTowns?: string[];
  neighbouringStates?: string[];
  /** Administrative seat of each LGA (Area Council). Only for rows that have been checked. `note` is a short public paragraph. */
  lgas?: { name: string; headquarters?: string; note?: string }[];
  /** Replaces the stored population only while it still equals `was` (compare-and-set), and records what it is and where it comes from. */
  population?: { value: number; was?: number; year: number; basis: "CENSUS" | "PROJECTION" | "ESTIMATE"; source: string; sourceUrl?: string };
  landArea?: { source: string };
  references?: { label: string; publisher?: string; url?: string }[];
  /** Admin-only to-do list for editors. Written once; never overwrites notes already in the database. */
  editorialNotes?: string;
  /** An institution's official name changed: the existing row (and its photo) is renamed in place. */
  renames?: { kind: PlaceKindName; from: string; to: string }[];
}
