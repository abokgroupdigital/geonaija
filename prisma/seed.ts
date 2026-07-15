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
{
    id: "NG-KD",
    name: "Kaduna",
    capital: "Kaduna",
    geopoliticalZone: "NORTH_WEST" as const,
    dateCreated: "May 27, 1967",
    population: 6113503,
    landAreaKm2: 46053,
    governorName: "Uba Sani",
    governorProfile:
      "Sen. Uba Sani, CON (born 31 December 1970 in Zaria) has served as Governor of Kaduna State since 2023. A former Senator representing Kaduna Central, he headed the Senate Committee on Banking, Insurance and Other Financial Institutions and previously served as Special Assistant to President Olusegun Obasanjo on Public Affairs.",
    history:
      "Kaduna traces to 1917, when the colonial capital of the Northern Provinces moved there under Lord Lugard. It became Kaduna State in 1976, renamed from the North Central State created in 1967. In 1987, its northern half was carved off to form Katsina State. The state is also home to the Nok archaeological site, evidence of one of Africa's earliest known civilisations, dating back roughly 2,500 years. Its official 2006 census population was 6,113,503; more recent unofficial estimates run higher.",
    contactAddress: "Kaduna State Government House, Kaduna",
    contactPhone: null,
    contactEmail: null,
    tourismOverview:
      "Home to one of Africa's most significant archaeological sites, alongside colonial-era architecture and the ancient city of Zaria.",
    touristAttractions: [
      "Nok Village archaeological site",
      "National Museum, Kaduna",
      "Lugard Hall",
      "Ancient city of Zaria",
    ],
    agricultureOverview:
      "A major agricultural collection point in the north, historically trading cotton, peanuts, shea nuts, and hides and skins.",
    mainCrops: ["Cotton", "Peanuts", "Shea nuts", "Maize"],
    investmentOverview:
      "One of northern Nigeria's largest industrial centres, historically Nigeria's largest textile-manufacturing hub, with steel, aluminium, cement, and petrochemical industries.",
    keySectors: ["Manufacturing", "Textiles", "Steel & aluminium", "Petrochemicals", "Agro-processing"],
    infrastructureOverview:
      "Served by Kaduna International Airport, a major rail junction connecting Lagos, Port Harcourt, and northern routes, and the completed Abuja-Kaduna standard-gauge railway.",
    notableInstitutions: ["Ahmadu Bello University (Zaria)", "Nigerian Defence Academy", "Nuhu Bamali Polytechnic"],
    resources: [
      {
        name: "Tin and tantalite",
        type: "MINERAL" as const,
        description: "Mined near Kafanchan on the western edge of the Jos Plateau.",
        economicImportance: "Supports local mining activity and export earnings.",
        industrialUses: "Electronics and alloy manufacturing.",
        locationWithinState: "Kafanchan area.",
      },
    ],
  },
  {
    id: "NG-KT",
    name: "Katsina",
    capital: "Katsina",
    geopoliticalZone: "NORTH_WEST" as const,
    dateCreated: "September 23, 1987",
    population: 5801584,
    landAreaKm2: 24192,
    governorName: "Dikko Umaru Radda",
    governorProfile:
      "Dikko Umaru Radda, Ph.D, CON (born 1969) has served as Governor of Katsina State since 2023, and secured the APC ticket for a second term in May 2026. He has emphasized data-driven governance, directing state agencies to align planning with current population and demographic data.",
    history:
      "Katsina State was created on 23 September 1987 from the former Kaduna State. Katsina city itself is far older: a historic Hausa kingdom and emirate believed founded in the 10th or 11th century, it became a major trans-Saharan trading centre after Islam's introduction in the 1450s. Two of Nigeria's former presidents, Umaru Musa Yar'Adua and Muhammadu Buhari, hail from Katsina State. Its official 2006 census population was 5,801,584.",
    contactAddress: "Katsina State Government House, Muhammadu Buhari House, Katsina",
    contactPhone: null,
    contactEmail: null,
    tourismOverview: "One of the oldest Hausa city-states, with monuments spanning nearly a thousand years of history.",
    touristAttractions: ["Gobaru Minaret", "National Museum, Katsina", "Kusugu Well, Daura"],
    agricultureOverview: "Over 80% of residents engage in agriculture, primarily subsistence farming and livestock rearing.",
    mainCrops: ["Millet", "Sorghum", "Maize", "Cotton", "Groundnuts"],
    investmentOverview:
      "State investment priorities include rice and wheat processing, sugar production, tanneries, tomato processing, fertilizer blending, and solid minerals exploration.",
    keySectors: ["Agro-processing", "Solid minerals", "Livestock & meat processing", "Textiles"],
    infrastructureOverview: "Served by Katsina Airport, with regular flights to Abuja and Lagos.",
    notableInstitutions: ["Umaru Musa Yar'adua University", "Federal University, Dutsin-Ma", "Katsina Islamic University"],
    resources: [
      {
        name: "Kaolin",
        type: "MINERAL" as const,
        description: "Industrial clay mineral found widely across the state.",
        economicImportance: "Input for ceramics, paper, and pharmaceutical industries.",
        industrialUses: "Ceramics whitening, paper coating.",
        locationWithinState: "Widespread deposits across the state.",
      },
      {
        name: "Gold",
        type: "MINERAL" as const,
        description: "Gold deposits identified across parts of the state, alongside manganese, uranium, and nickel.",
        economicImportance: "Potential for future solid minerals investment, a stated state government priority.",
        industrialUses: "Jewelry, electronics, investment.",
        locationWithinState: "Various LGAs, not yet fully commercially exploited.",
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
 