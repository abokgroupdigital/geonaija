import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

const states = [
  {
    id: "NG-LA",
    name: "Lagos",
    capital: "Ikeja",
    geopoliticalZone: "SOUTH_WEST" as const,
    dateCreated: "May 27, 1967",
    population: 9113605,
    landAreaKm2: 3577,
    governorName: "Babajide Sanwo-Olu",
    governorProfile:
      "Babajide Olusola Sanwo-Olu (born 25 June 1965) has served as Governor of Lagos State since 2019, re-elected in 2023. A graduate of the University of Lagos, London Business School, Lagos Business School, and Harvard's Kennedy School of Government, he held several Lagos State government roles before winning the governorship under the All Progressives Congress (APC).",
    history:
      "Lagos State was created on 27 May 1967 from the Colony Province and the former Lagos Federal Territory. It served as both state and federal capital until 1976, when the state capital moved to Ikeja; the federal capital later moved to Abuja in 1991. Though the smallest state by land area, Lagos is Nigeria's commercial and financial nerve centre, generating an estimated quarter of the country's GDP. Its population is genuinely disputed: the official 2006 census recorded 9,113,605 residents, while the state government's own figures and later projections put the real number well above 20 million today.",
    contactAddress: "Lagos State Government Secretariat, Alausa, Ikeja, Lagos",
    contactPhone: null,
    contactEmail: null,
    tourismOverview:
      "Lagos blends beaches, colonial history, and a fast-growing contemporary art and nightlife scene.",
    touristAttractions: [
      "Lekki Conservation Centre",
      "Tarkwa Bay Beach",
      "Nike Art Gallery",
      "Freedom Park Lagos",
      "National Museum Lagos",
    ],
    agricultureOverview:
      "A minor part of Lagos's economy relative to commerce, concentrated in outlying areas and fed through lagoon ports.",
    mainCrops: ["Cassava", "Oil palm", "Maize", "Vegetables", "Coconut"],
    investmentOverview:
      "Nigeria's financial and commercial capital, home to the country's major bank headquarters, the Lagos and Tin Can Island ports, and the Lekki Deep Sea Port. Generates an estimated 25% of national GDP.",
    keySectors: ["Banking & finance", "Ports & logistics", "Technology", "Manufacturing", "Real estate"],
    infrastructureOverview:
      "Served by Murtala Muhammed International Airport, the Lagos and Tin Can Island ports, the Lekki Deep Sea Port, and the Blue Line and Red Line urban rail systems.",
    notableInstitutions: [
      "University of Lagos",
      "Lagos State University",
      "Yaba College of Technology",
      "Pan-Atlantic University",
    ],
    resources: [
      {
        name: "Clay",
        type: "MINERAL" as const,
        description: "Industrial clay deposits used in construction materials.",
        economicImportance: "Supplies Lagos's large construction and ceramics sector.",
        industrialUses: "Bricks, tiles, and ceramics manufacturing.",
        locationWithinState: "Scattered deposits across mainland LGAs.",
      },
      {
        name: "Industrial sand",
        type: "MINERAL" as const,
        description: "Silica sand deposits used in glass and construction.",
        economicImportance: "Feeds local glass and construction industries.",
        industrialUses: "Glassmaking, construction aggregate.",
        locationWithinState: "Coastal and lagoon-adjacent areas.",
      },
    ],
  },
  {
    id: "NG-KN",
    name: "Kano",
    capital: "Kano",
    geopoliticalZone: "NORTH_WEST" as const,
    dateCreated: "May 27, 1967",
    population: 9401288,
    landAreaKm2: 20131,
    governorName: "Abba Kabir Yusuf",
    governorProfile:
      "Abba Kabir Yusuf (born 5 January 1963) has served as Governor of Kano State since May 2023. Before his election he served as Commissioner for Works, Housing and Transport under Governor Rabi'u Musa Kwankwaso and was a long-time political aide to him. Elected under the New Nigeria Peoples Party (NNPP), he moved to the All Progressives Congress (APC) in January 2026.",
    history:
      "Kano State was created on 27 May 1967 from the former Northern Region, one of the original 12 states formed under General Yakubu Gowon. Its history runs far deeper, though: Kano city's walled old town traces to the Hausa Kingdom of Kano, later becoming seat of the Kano Emirate after the Fulani jihad of 1804-08. By the 2006 census, Kano was Nigeria's most populous state at 9,401,288 residents; contemporary unofficial estimates run considerably higher, reflecting the same census disputes seen across the country.",
    contactAddress: "Kano State Government House, Kano",
    contactPhone: null,
    contactEmail: null,
    tourismOverview:
      "Kano's old walled city is one of West Africa's most significant historic urban centres, with architecture and markets dating back centuries.",
    touristAttractions: [
      "Kano City Walls",
      "Gidan Rumfa (Emir's Palace)",
      "Kurmi Market",
      "Dala Hill",
      "Kano Central Mosque",
    ],
    agricultureOverview:
      "Employs a majority of Kano's population, historically anchored by groundnut production (the famous 'groundnut pyramids') alongside grains and livestock, supported by irrigation from the Tiga Dam.",
    mainCrops: ["Groundnut", "Guinea corn", "Millet", "Maize", "Rice", "Cowpeas"],
    investmentOverview:
      "Nigeria's second-largest non-oil economy and the commercial hub of the north, with a large manufacturing base and one of the country's highest concentrations of small and medium enterprises.",
    keySectors: ["Leather & tanning", "Textiles", "Agro-processing", "Trade & commerce", "Manufacturing"],
    infrastructureOverview:
      "Served by Mallam Aminu Kano International Airport (operating since 1936), a rail link to Lagos and Port Harcourt, an inland dry port at Kumbotso, and a standard-gauge line under construction linking Kano to Kaduna and Abuja.",
    notableInstitutions: ["Bayero University Kano", "Kano State Polytechnic"],
    resources: [
      {
        name: "Groundnut",
        type: "AGRICULTURAL" as const,
        description: "Historically Kano's signature export crop, once stored in the famous 'groundnut pyramids.'",
        discoveryHistory: "Central to Kano's economy since the colonial period, when groundnuts became one of Nigeria's major export earners.",
        economicImportance: "Still a major cash crop and input for local processing industries.",
        industrialUses: "Groundnut oil pressing and animal feed production.",
        locationWithinState: "Widely cultivated across rural LGAs.",
      },
      {
        name: "Hides and skins",
        type: "AGRICULTURAL" as const,
        description: "By-product of Kano's large livestock sector, feeding the state's leather industry.",
        economicImportance: "Kano has the highest concentration of tanneries in Nigeria.",
        industrialUses: "Leather goods, tanning and export.",
        locationWithinState: "Processed mainly in and around Kano metropolitan LGAs.",
      },
    ],
  },
];

async function main() {
  for (const { resources, ...state } of states) {
    await prisma.state.upsert({
      where: { id: state.id },
      update: state,
      create: state,
    });

    for (const resource of resources) {
      const existing = await prisma.resource.findFirst({
        where: { stateId: state.id, name: resource.name },
      });

      if (existing) {
        await prisma.resource.update({ where: { id: existing.id }, data: resource });
      } else {
        await prisma.resource.create({ data: { ...resource, stateId: state.id } });
      }
    }

    console.log(`Seeded ${state.name}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });