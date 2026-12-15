import type { StateProfileSeed } from "./types";
import { CENSUS_SOURCE } from "../state-geography";

/**
 * Nasarawa State. Capital Lafia; created 1 October 1996 from Plateau State (existing record, unchanged).
 * Everything below was cross-checked against standard published listings (INEC, the 1999 Constitution, the 2006 census tables) from memory,
 * NOT re-opened online in this session, so nothing carries a "verified" date. See editorialNotes for exactly what an editor should confirm.
 */
export const nasarawa: StateProfileSeed = {
  stateName: "Nasarawa",
  slogan: "Home of Solid Minerals",
  governor: { name: "Abdullahi Audu Sule", was: "Abdullahi Sule", title: "Engr.", party: "APC", assumedOffice: "2019-05-29" },
  majorTowns: ["Lafia", "Keffi", "Akwanga", "Mararaba", "New Karu", "Nasarawa", "Nasarawa Eggon", "Doma", "Wamba", "Awe"],
  neighbouringStates: ["Kaduna", "Plateau", "Taraba", "Benue", "Kogi", "Federal Capital Territory"],
  lgas: [
    { name: "Akwanga", headquarters: "Akwanga" },
    { name: "Awe", headquarters: "Awe" },
    { name: "Doma", headquarters: "Doma" },
    {
      name: "Karu", headquarters: "New Karu",
      note: "Karu Local Government Area is an important population and urban development centre in Nasarawa State. Its proximity to Abuja has contributed to rapid urbanisation, particularly around New Karu and Mararaba, which accommodate many people who work or conduct business in the Federal Capital Territory.",
    },
    { name: "Keana", headquarters: "Keana" },
    { name: "Keffi", headquarters: "Keffi" },
    { name: "Kokona", headquarters: "Garaku" },
    { name: "Lafia", headquarters: "Lafia" },
    { name: "Nasarawa", headquarters: "Nasarawa" },
    { name: "Nasarawa Eggon", headquarters: "Nasarawa Eggon" },
    { name: "Obi", headquarters: "Obi" },
    { name: "Toto", headquarters: "Toto" },
    { name: "Wamba", headquarters: "Wamba" },
  ],
  population: { value: 1869377, was: 1826883, year: 2006, basis: "CENSUS", source: CENSUS_SOURCE },
  landArea: { source: "27,117 km² is the figure commonly cited for Nasarawa State and is the value already stored; the measuring authority and method are not stated in the sources reviewed." },
  notableInstitutions: [
    "Federal University of Lafia", "Nasarawa State University, Keffi", "Federal Polytechnic, Nasarawa",
    "Isa Mustapha Agwai I Polytechnic, Lafia", "Federal College of Education (Technical), Akwanga",
  ],
  places: [
    { kind: "UNIVERSITY", name: "Federal Polytechnic, Nasarawa", location: "Nasarawa", institutionType: "Polytechnic", ownership: "Federal" },
    { kind: "UNIVERSITY", name: "Isa Mustapha Agwai I Polytechnic, Lafia", location: "Lafia", institutionType: "Polytechnic", ownership: "State" },
    { kind: "UNIVERSITY", name: "Federal College of Education (Technical), Akwanga", location: "Akwanga", institutionType: "College of Education", ownership: "Federal" },
  ],
  references: [
    { label: "Nasarawa State Government", publisher: "Nasarawa State Government", url: "https://nasarawastate.gov.ng" },
    { label: "Independent National Electoral Commission: states, local government areas and wards", publisher: "INEC", url: "https://inecnigeria.org" },
  ],
  editorialNotes: [
    "NASARAWA: items an editor should confirm against official sources before marking them verified.",
    "1. Karu LGA headquarters: entered as \"New Karu\" (as supplied). Published listings differ on whether the seat is called Karu or New Karu. Confirm with the Karu LGA secretariat or INEC.",
    "2. Population: the database held 1,826,883 with no stated source. The 2006 census count in the National Population Commission tables is 1,869,377; the stored figure was replaced by it (compare-and-set) and the old value is recorded here. Check both against the NPC tables. The brief's 2,632,239 \"2019 projection\" could not be traced to a source and is NOT published.",
    "3. Land area 27,117 km²: matches the stored value; official source and method not confirmed.",
    "4. Governor: Engr. Abdullahi Audu Sule, in office since 29 May 2019 and re-elected in 2023; the term runs to May 2027, so re-check after the 2027 elections.",
    "5. Neighbours (Kaduna, Plateau, Taraba, Benue, Kogi, FCT): consistent with standard maps; confirm against the official boundary description.",
    "6. Added institutions (Federal Polytechnic Nasarawa, Isa Mustapha Agwai I Polytechnic Lafia, Federal College of Education (Technical) Akwanga): confirm official names.",
  ].join("\n"),
};
