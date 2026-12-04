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
  /** An institution's official name changed: the existing row (and its photo) is renamed in place. */
  renames?: { kind: PlaceKindName; from: string; to: string }[];
}
