import "dotenv/config";
import prisma from "@/lib/prisma";

/**
 * Starter registry entries. ALL ARE INACTIVE: a human must confirm each URL is the right
 * official page and activate it in /admin/sources before the engine will ever fetch it.
 */
const SOURCES = [
  { name: "National Bureau of Statistics", url: "https://nigerianstat.gov.ng", sourceType: "HTML" as const, authority: "OFFICIAL_GOVERNMENT" as const, reliability: 0.95, allowedCategories: ["population", "economy"], notes: "Confirm the exact publication page before activating." },
  { name: "Independent National Electoral Commission", url: "https://inecnigeria.org", sourceType: "HTML" as const, authority: "OFFICIAL_GOVERNMENT" as const, reliability: 0.95, allowedCategories: ["governors"], notes: "Use the specific election-results/governors page." },
  { name: "NERDC", url: "https://nerdc.gov.ng", sourceType: "HTML" as const, authority: "OFFICIAL_GOVERNMENT" as const, reliability: 0.9, allowedCategories: ["education"], notes: "Curriculum material." },
];

async function main() {
  for (const s of SOURCES) {
    await prisma.dataSource.upsert({ where: { name: s.name }, update: {}, create: { ...s, active: false } });
    console.log("registered (inactive):", s.name);
  }
}
main().finally(() => prisma.$disconnect());
