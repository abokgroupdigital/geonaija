/**
 * Constitutional facts that are identical for every profile and never change with a governor or an election:
 * the number of Local Government Areas (Area Councils in the FCT) and of Senatorial Districts.
 * Keyed by the state's name exactly as stored in the database. tests/state-profile.test.ts checks the total is 774.
 */
export const LGA_COUNTS: Record<string, number> = {
  Abia: 17, Adamawa: 21, "Akwa Ibom": 31, Anambra: 21, Bauchi: 20, Bayelsa: 8, Benue: 23, Borno: 27,
  "Cross River": 18, Delta: 25, Ebonyi: 13, Edo: 18, Ekiti: 16, Enugu: 17, "Federal Capital Territory": 6,
  Gombe: 11, Imo: 27, Jigawa: 27, Kaduna: 23, Kano: 44, Katsina: 34, Kebbi: 21, Kogi: 21, Kwara: 16,
  Lagos: 20, Nasarawa: 13, Niger: 25, Ogun: 20, Ondo: 18, Osun: 30, Oyo: 33, Plateau: 17, Rivers: 23,
  Sokoto: 23, Taraba: 16, Yobe: 17, Zamfara: 14,
};

/** Every state has 3 Senatorial Districts; the FCT has 1 (Constitution of the Federal Republic of Nigeria, 1999). */
export function senatorialDistrictsFor(stateName: string): number {
  return isFct(stateName) ? 1 : 3;
}

export const isFct = (name: string) => /^(fct|federal capital territory)$/i.test(name.trim());

/**
 * Nigeria's national population, as an ESTIMATE. The last census was in 2006 (and the state records hold those counts), so adding the
 * state figures up gives roughly 140 million, which understates today's population. Recent UN estimates put it above 230 million.
 * This is the only national population figure the site shows; update it here when a newer estimate is adopted.
 */
export const NIGERIA_POPULATION = {
  value: 230_000_000,
  display: "230M+",
  year: 2024,
  basis: "ESTIMATE",
  source: "United Nations, World Population Prospects (estimate); Nigeria's last national census was in 2006",
} as const;
