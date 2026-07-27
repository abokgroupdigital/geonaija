import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

const states = [
  {
    id: "NG-AK",
    name: "Akwa Ibom",
    capital: "Uyo",
    geopoliticalZone: "SOUTH_SOUTH" as const,
    dateCreated: "September 23, 1987",
    population: 3178950,
    landAreaKm2: 7081,
    governorName: "Umo Eno",
    governorProfile:
      "Pastor Umo Bassey Eno (APC, born 24 April 1964) has served as Governor of Akwa Ibom State since May 2023. A clergyman and businessman before politics, he previously served as the state's Commissioner for Lands and Water Resources. His administration runs the 'ARISE Agenda' and presented a ₦1.39 trillion 2026 budget without new borrowing.",
    history:
      "Akwa Ibom State was created on 23 September 1987 from the former Cross River State. Its official 2006 census population was 3,178,950. A coastal state bordering Cross River, Rivers, and Abia, it is among Nigeria's leading oil-producing states.",
    contactAddress: "Akwa Ibom State Government House, Uyo",
    contactPhone: null,
    contactEmail: null,
    tourismOverview:
      "The state's ARISE Agenda has made tourism a strategic priority, with a proposed ₦16 billion for tourism sector reforms in the 2026 budget, developing hubs in Ikot Abasi, Itu, Mkpat Enin, and Eastern Obolo.",
    touristAttractions: ["Ibeno Beach", "Godswill Akpabio International Stadium", "Ibom Hall"],
    agricultureOverview: "Agriculture remains significant alongside the dominant oil economy, supporting rural livelihoods across the state.",
    mainCrops: ["Oil palm", "Cassava", "Fish"],
    investmentOverview:
      "A leading oil-producing state, with a 2026 budget of ₦1.39 trillion focused on food security, infrastructure, and rural development. The administration also plans to redevelop its Abuja property into Ibom Hotels and Apartments.",
    keySectors: ["Oil & gas", "Tourism & hospitality", "Agriculture", "Healthcare"],
    infrastructureOverview: "A 350-bed Ibom International Hospital with oncology and specialist departments has been established, alongside statewide 24-hour emergency ambulance service.",
    notableInstitutions: ["University of Uyo"],
    resources: [
      {
        name: "Crude oil and natural gas",
        type: "MINERAL" as const,
        description: "Akwa Ibom is among Nigeria's leading oil-producing states, with reserves forming the bedrock of its economy.",
        economicImportance: "The dominant source of state and federal derivation revenue.",
        industrialUses: "Refining, petrochemicals, export.",
        locationWithinState: "Onshore and offshore fields.",
      },
    ],
  },
  {
    id: "NG-CR",
    name: "Cross River",
    capital: "Calabar",
    geopoliticalZone: "SOUTH_SOUTH" as const,
    dateCreated: "May 27, 1967",
    population: 2892988,
    landAreaKm2: 20156,
    governorName: "Bassey Otu",
    governorProfile:
      "Bassey Edet Otu (APC, born 18 October 1959), popularly known as 'Sweet Prince,' has served as Governor of Cross River State since May 2023. A former Senator and House of Representatives member for Calabar, his 'People First' administration signed a ₦961 billion 2026 Appropriation Bill focused on measurable Human Development Index outcomes.",
    history:
      "Cross River State was created on 27 May 1967 as the South-Eastern State, renamed Cross River in 1976. Nicknamed 'The People's Paradise,' it borders Cameroon and takes its name from the Cross River (Oyono) running through it. Its official 2006 census population was 2,892,988.",
    contactAddress: "Cross River State Government House, Calabar",
    contactPhone: null,
    contactEmail: null,
    tourismOverview:
      "Nigeria's premier tourist destination, home to the annual Calabar Carnival and vast protected rainforest.",
    touristAttractions: ["Obudu Mountain Resort", "Agbokim Waterfalls", "Kwa Falls", "Cross River National Park", "Tinapa Business Resort", "Ikom Monoliths", "Calabar Carnival"],
    agricultureOverview: "One of Nigeria's largest agrarian economies, with arable land suited to a wide variety of crops.",
    mainCrops: ["Cocoa", "Rubber", "Rice", "Cassava"],
    investmentOverview:
      "A diversified, service-led economy built on tourism, hospitality, and agriculture rather than oil dependence, with a 2026 budget of ₦961 billion prioritizing rural connectivity and urban renewal (67% capital expenditure).",
    keySectors: ["Tourism & hospitality", "Agriculture", "Solid minerals", "MICE industry"],
    infrastructureOverview: "The Greater Calabar Haulage and Satellite City Project and a modernized Calabar Central Market are underway as public-private infrastructure investments.",
    notableInstitutions: ["University of Calabar", "Cross River University of Technology"],
    resources: [
      {
        name: "Crude oil and natural gas",
        type: "MINERAL" as const,
        description: "Large reserves forming a core part of the state's economic base.",
        economicImportance: "A significant contributor to state revenue.",
        industrialUses: "Refining, export.",
        locationWithinState: "Coastal and offshore areas.",
      },
      {
        name: "Limestone and salt",
        type: "MINERAL" as const,
        description: "Among a wide range of solid minerals found in the state, including coal, manganese, mica, gold, and kaolin.",
        economicImportance: "Supports local cement and construction industries.",
        industrialUses: "Cement production, construction materials.",
        locationWithinState: "Various LGAs.",
      },
    ],
  },
  {
    id: "NG-AN",
    name: "Anambra",
    capital: "Awka",
    geopoliticalZone: "SOUTH_EAST" as const,
    dateCreated: "August 27, 1991",
    population: 4177828,
    landAreaKm2: 4844,
    governorName: "Charles Soludo",
    governorProfile:
      "Prof. Charles Chukwuma Soludo, CFR (born 28 July 1960), an economics professor and former Governor of the Central Bank of Nigeria, has served as the fifth democratically elected Governor of Anambra State since 2022.",
    history:
      "Present-day Anambra State was created on 27 August 1991, when the old Anambra State (itself formed in 1976) was split into Anambra and Enugu States. The area's history stretches to the 9th century AD, evidenced by archaeological finds at Igbo-Ukwu, home to the ancient Kingdom of Nri, one of the earliest known divine-kingship systems in West Africa. Its official 2006 census population was 4,177,828. Notable Anambra-born figures include Dr Alex Ekwueme, Nigeria's first Vice President, and Chief Emeka Anyaoku, the first African Secretary-General of the Commonwealth.",
    contactAddress: "Anambra State Government House, Awka",
    contactPhone: null,
    contactEmail: null,
    tourismOverview: "Home to the Igbo-Ukwu archaeological site, evidence of sophisticated bronze and iron work dating back over a thousand years.",
    touristAttractions: ["Igbo-Ukwu archaeological site"],
    agricultureOverview: "A mixed economy with agriculture alongside major commercial and industrial hubs at Onitsha and Nnewi.",
    mainCrops: ["Yam", "Cassava", "Rice", "Palm produce"],
    investmentOverview:
      "Onitsha and Nnewi rank among Nigeria's largest commercial and industrial cities respectively; major industries include breweries, textiles, and soft drinks bottling.",
    keySectors: ["Trade & commerce", "Manufacturing", "Oil & gas", "Solid minerals"],
    infrastructureOverview: "Onitsha hosts one of West Africa's largest markets, anchoring the state's trade-driven economy.",
    notableInstitutions: ["Nnamdi Azikiwe University", "Chukwuemeka Odumegwu Ojukwu University"],
    resources: [
      {
        name: "Gypsum, kaolin and bauxite",
        type: "MINERAL" as const,
        description: "Principal minerals found across the state, alongside iron ore and lead deposits.",
        economicImportance: "Feeds local ceramics and construction industries.",
        industrialUses: "Ceramics, construction materials.",
        locationWithinState: "Various LGAs.",
      },
      {
        name: "Natural gas and crude oil",
        type: "MINERAL" as const,
        description: "Present in parts of the state, contributing to state revenue.",
        economicImportance: "Supplementary source of state income alongside trade and commerce.",
        industrialUses: "Refining, export.",
        locationWithinState: "Southern parts of the state.",
      },
    ],
  },
  {
    id: "NG-EN",
    name: "Enugu",
    capital: "Enugu",
    geopoliticalZone: "SOUTH_EAST" as const,
    dateCreated: "August 27, 1991",
    population: 3267837,
    landAreaKm2: 7161,
    governorName: "Peter Mbah",
    governorProfile:
      "Dr. Peter Ndubuisi Mbah (PDP), a finance analyst and maritime legal practitioner, has served as Governor of Enugu State since 29 May 2023. His administration presented a ₦1.62 trillion 2026 'Budget of Renewed Momentum,' targeting growth of the state's GDP from $4.4 billion to $30 billion.",
    history:
      "Enugu State was created on 27 August 1991 from the old Anambra State. Its capital, Enugu ('the top of the hill'), was a major coal mining centre from the colonial period, giving the state its nickname 'Coal City State.' Coal was discovered at Udi Ridge in 1909 by British mining engineer Albert Kitson. Enugu has served as capital of the Southern Provinces, the Eastern Region, the breakaway Republic of Biafra, and East Central State in turn. Its official 2006 census population was 3,267,837.",
    contactAddress: "Enugu State Government House, Enugu",
    contactPhone: null,
    contactEmail: null,
    tourismOverview: "Colonial-era coal-mining heritage sites and hilly terrain around the capital give the 'Coal City' its character.",
    touristAttractions: ["Ngwo Pine Forest", "Nike Lake"],
    agricultureOverview: "Sixty percent of the workforce farms; cassava, yam, maize, and rice are the leading crops, with a new 300,000-hectare Land Bank project underway in Isi-Uzo LGA.",
    mainCrops: ["Yam", "Corn", "Cassava", "Oil palm", "Cashew", "Rice"],
    investmentOverview:
      "A 2026 budget of ₦1.62 trillion allocates 80% to capital projects. The 'New Enugu Smart City' initiative is transforming the Nike axis, and Internally Generated Revenue is projected to exceed ₦400 billion, a 221.6% increase over 2024.",
    keySectors: ["Coal & solid minerals", "Agriculture", "Real estate & smart city development", "Logistics"],
    infrastructureOverview: "The Nsukka Smart Transport Terminal and a new logistics terminal at Obollo-Afor opened in early 2026, alongside dualization of the Abakpa Nike-Opi road.",
    notableInstitutions: ["University of Nigeria, Nsukka"],
    resources: [
      {
        name: "Coal",
        type: "MINERAL" as const,
        description: "Enugu's defining mineral resource, historically mined at the Udi Ridge since 1909, giving the state its 'Coal City' nickname.",
        discoveryHistory: "Discovered in 1909 by British mining engineer Albert Kitson while prospecting for silver.",
        economicImportance: "Historically central to the state and national economy during the colonial and early independence periods.",
        industrialUses: "Power generation, industrial fuel.",
        locationWithinState: "Udi Ridge and surrounding areas.",
      },
      {
        name: "Iron ore, limestone and marble",
        type: "MINERAL" as const,
        description: "Additional solid minerals found across the state.",
        economicImportance: "Supports local construction materials industry.",
        industrialUses: "Construction, cement production.",
        locationWithinState: "Various LGAs.",
      },
    ],
  },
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
  {
    id: "NG-SO",
    name: "Sokoto",
    capital: "Sokoto",
    geopoliticalZone: "NORTH_WEST" as const,
    dateCreated: "March 1976",
    population: 3702676,
    landAreaKm2: 25972,
    governorName: "Ahmed Aliyu",
    governorProfile:
      "Dr. Ahmed Aliyu Sokoto (born 1 January 1970) has served as Governor of Sokoto State since 2023. He previously served as Deputy Governor of Sokoto State from 2015 until his resignation in 2018, and worked for years in state finance and audit roles before entering elective politics.",
    history:
      "Sokoto State was created in 1976 from the division of the North Western State into Sokoto and Niger States; Kebbi State later split off in 1991, and Zamfara in 1996. The city of Sokoto has a far older significance as the historic seat of the Sokoto Caliphate, founded by Usman dan Fodio in 1809, once the largest state in West Africa. Its Sultan remains a leading figure in Nigerian Islam today. Its official 2006 census population was 3,702,676.",
    contactAddress: "Sokoto State Government House, Sokoto",
    contactPhone: null,
    contactEmail: null,
    tourismOverview:
      "Known as the 'Seat of the Caliphate,' with deep Islamic historical and religious significance dating to the 19th century.",
    touristAttractions: ["Sultan of Sokoto's Palace", "Sokoto Central Market", "Hubbare (Usman dan Fodio's tomb)"],
    agricultureOverview:
      "Agriculture and livestock rearing employ over 80% of residents; historically a major centre for horse breeding and cattle raising, with rice and cotton cultivation.",
    mainCrops: ["Rice", "Cotton", "Millet", "Sorghum"],
    investmentOverview:
      "A 2026 budget of over ₦758 billion emphasizes capital projects (72% of spend), with Wamako LGA as an industrial hub, home to a major BUA Cement plant.",
    keySectors: ["Cement & construction materials", "Agriculture", "Trans-Saharan trade", "Livestock"],
    infrastructureOverview:
      "Served by Sadiq Abubakar III International Airport; the state government's 2026 'Smart Agenda' targets modernizing township roads across the capital and major LGA headquarters.",
    notableInstitutions: ["Usmanu Danfodiyo University", "Sokoto State University"],
    resources: [],
  },
  {
    id: "NG-JI",
    name: "Jigawa",
    capital: "Dutse",
    geopoliticalZone: "NORTH_WEST" as const,
    dateCreated: "August 27, 1991",
    population: 4361002,
    landAreaKm2: 22410,
    governorName: "Umar A. Namadi",
    governorProfile:
      "Malam Umar A. Namadi (APC) has served as Governor of Jigawa State since May 2023, having previously served as Deputy Governor from 2019 and Commissioner of Finance and Economic Planning from 2015-2019. His administration runs a '12-Point Greater Jigawa Agenda,' focused on agricultural mechanization and investment promotion.",
    history:
      "Jigawa State was created on 27 August 1991 from the northeastern portion of the former Kano State, under the military administration of General Ibrahim Babangida. It is organized around five historic emirates: Hadejia, Kazaure, Gumel, Ringim, and Dutse. Its official 2006 census population was 4,361,002; the state government's own 2023 estimate places the population closer to 7.7 million.",
    contactAddress: "Government House, Dutse, Jigawa State",
    contactPhone: null,
    contactEmail: null,
    tourismOverview:
      "A historically underdeveloped tourism sector the state is now promoting alongside its agriculture and renewable energy investment push.",
    touristAttractions: ["Dutse Rock (Dutse Mountains)", "Kafin Hausa historic emirate sites"],
    agricultureOverview:
      "Nigeria's leading producer of sesame and hibiscus, and among the top producers of wheat, rice, sorghum, millet, and tomatoes, aided by over 411,000 hectares of Fadama wetlands suitable for year-round farming.",
    mainCrops: ["Sesame", "Hibiscus", "Wheat", "Rice", "Sorghum", "Millet"],
    investmentOverview:
      "Ranked the 2nd easiest place to do business in Nigeria (PEBEC Sub-national Ease of Doing Business Survey). Priority sectors include agriculture, solid minerals, manufacturing, and renewable energy, anchored by the Maigatari Border Free Zone bordering Niger, Chad, and Cameroon.",
    keySectors: ["Agriculture & agro-processing", "Solid minerals", "Renewable energy", "Cross-border trade"],
    infrastructureOverview:
      "Over 3,600 km of paved roads connecting major towns; a 1GW solar plant is planned for Gwiwa LGA, and Gagarawa Industrial Park is under development as a regional manufacturing and trade hub.",
    notableInstitutions: ["Federal University, Dutse"],
    resources: [
      {
        name: "Solid minerals",
        type: "MINERAL" as const,
        description: "Deposits of more than ten different mineral types spread across the Chad Formation and Basement Complex geological formations.",
        economicImportance: "A stated state government priority for future mining and export investment.",
        industrialUses: "Mining and export, not yet fully commercially developed.",
        locationWithinState: "Spread across multiple LGAs.",
      },
    ],
  },
  {
    id: "NG-KE",
    name: "Kebbi",
    capital: "Birnin Kebbi",
    geopoliticalZone: "NORTH_WEST" as const,
    dateCreated: "August 27, 1991",
    population: 3256541,
    landAreaKm2: 36985,
    governorName: "Nasir Idris",
    governorProfile:
      "Comrade Dr. Nasir Idris (Kauran Gwandu) is the 9th Governor of Kebbi State, in office since 29 May 2023. A former national president of the Nigeria Union of Teachers (NUT), his administration runs an economic blueprint nicknamed 'Kauranomics,' focused on social inclusion, agricultural advancement, and fiscal responsibility.",
    history:
      "Kebbi State, nicknamed the 'Land of Equity,' was created on 27 August 1991 from the former Sokoto State. The area became part of the Songhai Empire in the 15th century and later resisted the Fulani jihad before largely converting to Islam through peaceful means later in the 19th century. Its official 2006 census population was 3,256,541.",
    contactAddress: "Kebbi State Government House, Birnin Kebbi",
    contactPhone: null,
    contactEmail: null,
    tourismOverview:
      "Best known internationally for the Argungu International Fishing and Cultural Festival, one of Nigeria's most famous cultural events.",
    touristAttractions: [
      "Argungu International Fishing and Cultural Festival",
      "Kanta Museum, Argungu",
      "Hubbare (tomb of Sheikh Abdullahi Dan Fodio), Gwandu",
      "Girmache Shrine, Zuru",
    ],
    agricultureOverview:
      "One of Nigeria's leading rice-producing states, home to the WACOT rice farm and the CBN Anchor Borrowers rice and wheat program, alongside millet, groundnuts, onions, and cotton.",
    mainCrops: ["Rice", "Millet", "Wheat", "Guinea corn", "Onion", "Groundnut", "Cotton"],
    investmentOverview:
      "A pioneer state in the Presidential Artisanal Gold Mining Development Initiative (PAGMI), formalizing artisanal gold mining. The 2026 budget of ₦642.9 billion allocates 75% to capital expenditure.",
    keySectors: ["Agriculture & agro-processing", "Solid minerals", "Fishing", "Livestock"],
    infrastructureOverview:
      "Served by road links to Sokoto, Niger State, and the Republic of Benin; ongoing dualization of roads linking Birnin Kebbi and Jega to international trade routes.",
    notableInstitutions: ["Waziri Umaru Federal Polytechnic, Birnin Kebbi"],
    resources: [
      {
        name: "Gold",
        type: "MINERAL" as const,
        description: "Artisanal gold mining formalized under the federal PAGMI initiative, with Kebbi among the pioneer states.",
        economicImportance: "Provides income and formal employment for thousands of registered artisanal miners.",
        industrialUses: "Jewelry, export, investment.",
        locationWithinState: "Yauri and other LGAs.",
      },
      {
        name: "Kaolin, gypsum and marble",
        type: "MINERAL" as const,
        description: "Industrial minerals found across the state alongside salt and glassware-grade deposits.",
        economicImportance: "Potential input for construction and ceramics industries.",
        industrialUses: "Construction materials, ceramics.",
        locationWithinState: "Various LGAs.",
      },
    ],
  },
  {
    id: "NG-ZA",
    name: "Zamfara",
    capital: "Gusau",
    geopoliticalZone: "NORTH_WEST" as const,
    dateCreated: "October 1, 1996",
    population: 3278873,
    landAreaKm2: 38418,
    governorName: "Dauda Lawal",
    governorProfile:
      "Dr. Dauda Lawal has served as Governor of Zamfara State since 2023, elected under the Peoples Democratic Party (PDP). His administration runs a 'Six-Point Rescue Agenda' focused on security, agriculture, healthcare, education, infrastructure, and social empowerment, backed by an ₦861 billion 2026 budget.",
    history:
      "Zamfara State was created on 1 October 1996 from Sokoto State under the military regime of General Sani Abacha. The Zamfara Kingdom traces back to the 11th century, one of the historic Hausa city-states. The state gained particular national attention in 2000 when then-Governor Ahmad Sani Yerima made it the first Nigerian state to adopt Sharia law in full. Its official 2006 census population was 3,278,873; the governor cited a 2026 population estimate of around 5.3 million.",
    contactAddress: "Zamfara State Government House, Gusau",
    contactPhone: null,
    contactEmail: null,
    tourismOverview: "Home to sites of historical and religious significance tied to the old Zamfara Kingdom.",
    touristAttractions: ["Jata ancient settlement"],
    agricultureOverview:
      "Agriculture-driven economy, with roughly 82% of the population depending on farming; the state government is moving its informal solid minerals mining sector toward formal regulation.",
    mainCrops: ["Millet", "Sorghum", "Rice", "Groundnut"],
    investmentOverview:
      "Priority sectors include mechanized agriculture, agro-processing, and solid minerals, backed by partnerships with the Ministry of Finance Incorporated (MoFI) and the African Development Bank. A new Zamfara Institute of Information Technology (ZIIT) opened in 2026 to train residents in cybersecurity, AI, and data science.",
    keySectors: ["Agriculture & agro-processing", "Solid minerals", "Technology & skills training"],
    infrastructureOverview:
      "A new Gusau International Airport is under construction as a state investment priority, alongside a ₦25 billion water expansion project linking Gusau, Talata Mafara, Tsafe, and Kaura Namoda.",
    notableInstitutions: ["Zamfara Institute of Information Technology (ZIIT)"],
    resources: [],
  },
  {
    id: "NG-OG",
    name: "Ogun",
    capital: "Abeokuta",
    geopoliticalZone: "SOUTH_WEST" as const,
    dateCreated: "February 3, 1976",
    population: 3728098,
    landAreaKm2: 16980,
    governorName: "Dapo Abiodun",
    governorProfile:
      "Prince Dapo Abiodun (APC) has served as the fifth Governor of Ogun State since 29 May 2019. A businessman before entering politics, his administration has emphasized industrialization, public-private partnerships, and infrastructure, including the new Gateway International Airport, which took its first commercial flight in October 2025.",
    history:
      "Ogun State was created on 3 February 1976 from the former Western State under General Murtala Muhammed. Its capital, Abeokuta, was founded around 1830 by Sodeke, a hunter who led Egba refugees to settle beneath Olumo Rock, which sheltered the Egba people during 19th-century wars. Ogun State turned 50 in 2026. Its official 2006 census-era population is 3,728,098; more recent estimates put it closer to 6.4 million.",
    contactAddress: "Ogun State Secretariat, Oke Mosan, Abeokuta",
    contactPhone: null,
    contactEmail: null,
    tourismOverview:
      "Anchored by Olumo Rock in Abeokuta and the globally recognised Ojude Oba Festival in Ijebu-Ode, one of Yorubaland's most celebrated cultural events.",
    touristAttractions: ["Olumo Rock", "Ojude Oba Festival, Ijebu-Ode", "Lisabi sacred forest", "Bilikisu Sungbo shrine", "Ebute Oni beach"],
    agricultureOverview:
      "Cassava, cocoa, kola nut, and rice are grown across the state, supporting rural livelihoods alongside its dense industrial base.",
    mainCrops: ["Cassava", "Cocoa", "Kola nut", "Rice"],
    investmentOverview:
      "One of Nigeria's most industrialised states, with the highest number of registered universities in the country (9). Home to the Dangote Cement plant (Ibese), Procter & Gamble (Agbara), and major cement production at Ewekoro and Sagamu, favoured by its position on the Lagos industrial corridor.",
    keySectors: ["Manufacturing", "Cement production", "Agro-processing", "Logistics"],
    infrastructureOverview:
      "Served by the new Gateway International Airport (Ilishan-Remo) and dense road links to Lagos; the 2026 budget includes 450km of new urban and rural roads.",
    notableInstitutions: ["Federal University of Agriculture, Abeokuta", "Olabisi Onabanjo University", "Covenant University", "Babcock University"],
    resources: [
      {
        name: "Limestone",
        type: "MINERAL" as const,
        description: "Major limestone deposits supporting large-scale cement production.",
        economicImportance: "Feeds Dangote Cement's Ibese plant, among the largest in West Africa.",
        industrialUses: "Cement manufacturing.",
        locationWithinState: "Ewekoro and Ibese areas.",
      },
      {
        name: "Bitumen",
        type: "MINERAL" as const,
        description: "Part of Nigeria's southwestern bitumen belt, alongside kaolin, phosphate, and gypsum deposits.",
        economicImportance: "Long-term potential for road construction material production, not yet fully commercially exploited.",
        industrialUses: "Road construction materials.",
        locationWithinState: "Southeastern parts of the state.",
      },
    ],
  },
  {
    id: "NG-OY",
    name: "Oyo",
    capital: "Ibadan",
    geopoliticalZone: "SOUTH_WEST" as const,
    dateCreated: "February 3, 1976",
    population: 5580894,
    landAreaKm2: 28453,
    governorName: "Seyi Makinde",
    governorProfile:
      "Engr. Seyi Makinde (PDP) has served as Governor of Oyo State since 2019. Under his 'Roadmap for Accelerated Development,' the state's economy has grown substantially, and his administration has pushed a major diversification into tourism, launching a 25-year Tourism Master Plan in 2026.",
    history:
      "Oyo State was created on 3 February 1976 from the former Western State, one of three states (with Ogun and Ondo) carved from it. Osun State was later split from its eastern portion in 1991. The state sits on territory once ruled by the powerful Oyo Empire, dominant in West Africa from the 14th to 19th centuries. Its capital, Ibadan, is the largest city in West Africa by landmass and home to the University of Ibadan, Nigeria's first university. Its official 2006 census population was 5,580,894.",
    contactAddress: "Oyo State Secretariat, Agodi, Ibadan",
    contactPhone: null,
    contactEmail: null,
    tourismOverview:
      "Nicknamed the 'Pace Setter State,' now pursuing an aggressive 25-year Tourism Master Plan targeting over 30 tourism sites, from suspended lakes to film villages.",
    touristAttractions: ["Cultural Landscape of Old Oyo", "Iyake Suspended Lake", "KAP Film Village, Igbojaiye", "World Twins Festival, Igbo-Ora"],
    agricultureOverview:
      "Rainforest in the south transitions to guinea savannah in the north, supporting maize, yam, cassava, millet, rice, cocoa, oil palm, and cashew cultivation.",
    mainCrops: ["Maize", "Yam", "Cassava", "Cocoa", "Oil palm", "Cashew"],
    investmentOverview:
      "State GDP grew from ₦2.75 trillion (2019) to ₦4.05 trillion (Q3 2022). Attracted Shell Nigeria Gas Limited's first gas project in the state, alongside growing agribusiness and solid minerals investment interest.",
    keySectors: ["Agribusiness", "Solid minerals", "Creative economy & tourism", "Sustainable energy"],
    infrastructureOverview:
      "Connected to Lagos via the Lagos-Ibadan Standard Gauge Railway and Expressway; served by Ibadan Airport (Samuel Ladoke Akintola International).",
    notableInstitutions: ["University of Ibadan", "Ladoke Akintola University of Technology, Ogbomoso"],
    resources: [],
  },
  {
    id: "NG-EK",
    name: "Ekiti",
    capital: "Ado-Ekiti",
    geopoliticalZone: "SOUTH_WEST" as const,
    dateCreated: "October 1, 1996",
    population: 2384212,
    landAreaKm2: 6353,
    governorName: "Biodun Oyebanji",
    governorProfile:
      "Biodun Abayomi Oyebanji (APC) has served as Governor of Ekiti State since October 2022, re-elected to a second term in 2026 on his 'Prosperity' agenda. He previously served as Secretary to the Ekiti State Government.",
    history:
      "Ekiti State was created on 1 October 1996, carved from the former Ondo State. Nicknamed the 'Fountain of Knowledge,' it has built a national reputation for producing teachers, academics, judges, and other professionals, and remains one of Nigeria's most politically competitive states. Its official 2006 census population was 2,384,212.",
    contactAddress: "Ekiti State Government House, Ado-Ekiti",
    contactPhone: null,
    contactEmail: null,
    tourismOverview:
      "Best known for Ikogosi Warm Springs, a rare natural site where warm and cold springs meet and flow side by side.",
    touristAttractions: ["Ikogosi Warm Springs", "Fajuyi Park, Ado-Ekiti"],
    agricultureOverview: "Farming remains a major livelihood, with cocoa as the leading cash crop.",
    mainCrops: ["Cocoa", "Cassava", "Yam", "Maize", "Rice", "Plantain", "Oil palm"],
    investmentOverview:
      "The Ekiti Knowledge Zone (EKZ) is attracting tech and research firms, while a new Special Agro-Industrial Processing Zone (SAPZ) opened in 2026 to process cassava and maize for export.",
    keySectors: ["Education & knowledge economy", "Agro-processing", "Technology", "Tourism"],
    infrastructureOverview: "Ongoing urban renewal in Ado-Ekiti includes a new bus terminal and pedestrian flyovers to ease congestion.",
    notableInstitutions: ["Ekiti State University", "Federal University Oye-Ekiti", "Bamidele Olumilua University of Education"],
    resources: [],
  },
  {
    id: "NG-ON",
    name: "Ondo",
    capital: "Akure",
    geopoliticalZone: "SOUTH_WEST" as const,
    dateCreated: "February 3, 1976",
    population: 3460877,
    landAreaKm2: 15500,
    governorName: "Lucky Aiyedatiwa",
    governorProfile:
      "Lucky Orimisan Aiyedatiwa (APC, born 12 January 1965) has served as Governor of Ondo State since December 2023, first as acting governor following Governor Rotimi Akeredolu's death, then winning a full term in the late-2024 election. He previously served as Deputy Governor from 2021.",
    history:
      "Ondo State, the 'Sunshine State,' was created on 3 February 1976 from the former Western State. It holds 75 kilometres of unbroken Atlantic coastline, the longest in Nigeria. Its official 2006 census population was 3,460,877.",
    contactAddress: "Ondo State Government House, Akure",
    contactPhone: null,
    contactEmail: null,
    tourismOverview:
      "Home to the Idanre Hills, a UNESCO World Heritage Site, alongside Atlantic beaches and the Owo Museum.",
    touristAttractions: ["Idanre Hills (UNESCO World Heritage Site)", "Owo Museum", "Araromi Beach"],
    agricultureOverview: "Nigeria's largest cocoa producer, with Idanre LGA as the leading production hub, now backed by a dedicated Cocoa Processing Zone.",
    mainCrops: ["Cocoa"],
    investmentOverview:
      "Holds an estimated 4 billion barrels of crude oil reserves. The Port of Ondo, a deep-sea port project in Ilaje LGA with an adjacent 2,771-hectare Free Trade Zone, anchors the state's 'Blue Economy' strategy to bypass congested Lagos ports.",
    keySectors: ["Oil & gas", "Cocoa & agro-processing", "Ports & logistics", "Bitumen mining"],
    infrastructureOverview: "The 2026 budget prioritizes infrastructure, dualizing roads across Akure, Owo, and Okitipupa.",
    notableInstitutions: ["Federal University of Technology, Akure"],
    resources: [
      {
        name: "Bitumen",
        type: "MINERAL" as const,
        description: "Commercial-scale bitumen deposits in the Irele and Agadagba-Obon axes, under active extraction partnerships as of 2026.",
        economicImportance: "Part of a national push to make Nigeria a net bitumen exporter.",
        industrialUses: "Road construction and asphalt production.",
        locationWithinState: "Irele and Agadagba-Obon.",
      },
      {
        name: "Crude oil",
        type: "MINERAL" as const,
        description: "An estimated 4 billion barrels of reserves, per the state government's own figures.",
        economicImportance: "A stated priority for exploration, refining, and gas processing investment.",
        industrialUses: "Refining, gas processing.",
        locationWithinState: "Coastal and offshore areas.",
      },
    ],
  },
  {
    id: "NG-OS",
    name: "Osun",
    capital: "Osogbo",
    geopoliticalZone: "SOUTH_WEST" as const,
    dateCreated: "August 27, 1991",
    population: 3416959,
    landAreaKm2: 9251,
    governorName: "Ademola Adeleke",
    governorProfile:
      "Senator Ademola Jackson Nurudeen Adeleke has served as Governor of Osun State since November 2022. His administration has pursued an investment-driven agenda, launching an official Investment Brochure in January 2026 through the Osun State Investment Promotion Agency (OSIPA).",
    history:
      "Osun State was created on 27 August 1991 from the former Oyo State, under the military government of General Ibrahim Babangida. Nicknamed the 'Land of Virtue,' the state's official 2006 census population was 3,416,959.",
    contactAddress: "Osun State Government House, Osogbo",
    contactPhone: null,
    contactEmail: null,
    tourismOverview: "Home to the Osun-Osogbo Sacred Grove, a UNESCO World Heritage Site sacred to the Osun River goddess and centre of the annual Osun-Osogbo Festival.",
    touristAttractions: ["Osun-Osogbo Sacred Grove (UNESCO World Heritage Site)"],
    agricultureOverview: "A recent focus on expanding cocoa, cashew, and oil palm planting under the state's agricultural revival push.",
    mainCrops: ["Cocoa", "Cashew", "Oil palm"],
    investmentOverview:
      "The 2026 Investment Brochure highlights priority sectors including agriculture, solid minerals, tourism, manufacturing, and renewable energy, backed by a one-stop investment shop at OSIPA.",
    keySectors: ["Agriculture & agro-processing", "Solid minerals", "Tourism & hospitality", "Digital economy"],
    infrastructureOverview: "New Innovation Tech Hubs are being established in Ede South and Ilesa West to train youth in coding and digital marketing.",
    notableInstitutions: ["Obafemi Awolowo University (Ile-Ife)", "Osun State University"],
    resources: [
      {
        name: "Gold",
        type: "MINERAL" as const,
        description: "Historic and modern gold mining activity around the Ilesa/Iperindo area.",
        economicImportance: "Part of the state's solid minerals investment push.",
        industrialUses: "Jewelry, export, investment.",
        locationWithinState: "Ilesa area.",
      },
    ],
  },
  {
    id: "NG-RI",
    name: "Rivers",
    capital: "Port Harcourt",
    geopoliticalZone: "SOUTH_SOUTH" as const,
    dateCreated: "May 27, 1967",
    population: 5198716,
    landAreaKm2: 11077,
    governorName: "Siminalayi Fubara",
    governorProfile:
      "Sir Siminalayi Fubara (PDP) has served as Governor of Rivers State since May 2023. His tenure was disrupted by a severe political dispute with the State House of Assembly, leading President Bola Tinubu to declare a six-month state of emergency on 18 March 2025, suspending Fubara, his deputy, and the Assembly. He was fully reinstated on 18 September 2025 and resumed office, later declaring the crisis over.",
    history:
      "Rivers State was created on 27 May 1967, one of the original 12 states, and takes its name from the Niger Delta's dense network of waterways. Nicknamed the 'Treasure Base of the Nation,' Port Harcourt is the commercial centre of Nigeria's oil industry. Its official 2006 census population was 5,198,716.",
    contactAddress: "Rivers State Government House, Port Harcourt",
    contactPhone: null,
    contactEmail: null,
    tourismOverview: "Coastal beaches, creeks, and cultural festivals along the Niger Delta, from Opobo through Bonny Island.",
    touristAttractions: ["Bonny Island", "Port Harcourt waterfronts"],
    agricultureOverview: "Agriculture is secondary to the dominant petroleum economy, though fishing and palm produce remain locally significant.",
    mainCrops: ["Oil palm", "Cassava", "Fish"],
    investmentOverview:
      "The commercial heart of Nigeria's oil industry, generating major national revenue despite historical challenges with infrastructure development and revenue management.",
    keySectors: ["Oil & gas", "Ports & maritime logistics", "Petrochemicals", "Trade"],
    infrastructureOverview: "Home to Port Harcourt International Airport and Nigeria's key oil export terminals and refineries.",
    notableInstitutions: ["University of Port Harcourt", "Rivers State University"],
    resources: [
      {
        name: "Crude oil and natural gas",
        type: "MINERAL" as const,
        description: "Rivers State is one of Nigeria's core oil- and gas-producing states, central to the national petroleum economy.",
        economicImportance: "The dominant driver of state and federal oil revenue.",
        industrialUses: "Refining, petrochemicals, export.",
        locationWithinState: "Widespread across onshore and offshore fields.",
      },
    ],
  },
  {
    id: "NG-BA",
    name: "Bayelsa",
    capital: "Yenagoa",
    geopoliticalZone: "SOUTH_SOUTH" as const,
    dateCreated: "October 1, 1996",
    population: 1704515,
    landAreaKm2: 10773,
    governorName: "Douye Diri",
    governorProfile:
      "Senator Douye Diri (APC) has served as Governor of Bayelsa State since February 2020, re-elected to a second term beginning February 2024. He defected from the PDP to the APC in October 2025. Known as the 'Miracle Governor,' he chairs the South-South Governors' Forum as of 2026.",
    history:
      "Bayelsa State was created on 1 October 1996 from the former Rivers State, under the military regime of General Sani Abacha. Its name combines acronyms of three of its local government areas: Brass, Yenagoa, and Sagbama. It is Nigeria's least populous state and has the fewest local government areas (8) of any state. Its official 2006 census population was 1,704,515.",
    contactAddress: "Bayelsa State Government House, Yenagoa",
    contactPhone: null,
    contactEmail: null,
    tourismOverview: "The longest coastline in the West African sub-region, with an extensive riverine and estuarine landscape characteristic of the Niger Delta.",
    touristAttractions: ["Niger Delta coastline and creeks"],
    agricultureOverview: "Palm oil milling, lumbering, palm wine tapping, and fishing remain significant alongside the dominant oil economy.",
    mainCrops: ["Oil palm", "Cassava", "Fish"],
    investmentOverview:
      "The state's 2026 'Budget of Assured Prosperity II' (₦1.01 trillion) funds a newly commissioned 60-megawatt gas turbine plant in Ogbia LGA, and the Nembe-Brass Road project aimed at unlocking a 'Blue Economy' via the Brass Atlantic Terminal.",
    keySectors: ["Oil & gas", "Power generation", "Blue economy & ports", "Agriculture"],
    infrastructureOverview: "The Rural Access Road Authority (RARA), established 2025, is improving riverine connectivity to remote LGAs like Southern Ijaw.",
    notableInstitutions: ["Niger Delta University"],
    resources: [
      {
        name: "Petroleum",
        type: "MINERAL" as const,
        description: "The most important mineral resource in the state, central to its economy.",
        economicImportance: "Primary source of state and federal revenue.",
        industrialUses: "Refining, export.",
        locationWithinState: "Widespread across the Niger Delta terrain.",
      },
    ],
  },
  {
    id: "NG-DE",
    name: "Delta",
    capital: "Asaba",
    geopoliticalZone: "SOUTH_SOUTH" as const,
    dateCreated: "August 27, 1991",
    population: 4112445,
    landAreaKm2: 16842,
    governorName: "Sheriff Oborevwori",
    governorProfile:
      "Rt. Hon. (Chief) Sheriff Francis Orohwedor Oborevwori (APC, born 19 June 1963) has served as Governor of Delta State since 2023. He holds degrees in political science from Ambrose Alli University and Delta State University, and previously served as Speaker of the Delta State House of Assembly.",
    history:
      "Delta State was created on 27 August 1991 from the southern half of the former Bendel State. Its capital, Asaba, sits on the west bank of the Niger River, while the economic centre is the coastal city of Warri. Its official 2006 census population was 4,112,445.",
    contactAddress: "Delta State Government House, Asaba",
    contactPhone: null,
    contactEmail: null,
    tourismOverview: "River Niger frontage and Niger Delta creeks, with Asaba serving as an emerging hub for education and transport.",
    touristAttractions: ["Asaba riverfront"],
    agricultureOverview: "A major exporter of petroleum, rubber, timber, palm oil, and palm kernels through its ports.",
    mainCrops: ["Cassava", "Rubber", "Oil palm", "Cashew", "Cocoa"],
    investmentOverview:
      "One of Nigeria's major oil and gas producers, with industries spanning steel production, glass and bottle manufacturing, textiles, plywood, and boatbuilding. Priority investment areas include agribusiness, manufacturing, healthcare, tourism, and energy.",
    keySectors: ["Oil & gas", "Manufacturing", "Agribusiness", "Ports & logistics"],
    infrastructureOverview: "The 2026 budget of ₦1.664 trillion allocates 70% to capital projects, an aggressive push for infrastructure expansion.",
    notableInstitutions: ["Delta State University, Abraka", "Federal University of Petroleum Resources, Effurun"],
    resources: [
      {
        name: "Crude oil",
        type: "MINERAL" as const,
        description: "Delta is one of the major oil- and gas-producing states in Nigeria.",
        economicImportance: "Central driver of state and federal derivation revenue.",
        industrialUses: "Refining, petrochemicals, export.",
        locationWithinState: "Onshore and offshore fields across the state.",
      },
      {
        name: "Silica, tar sand, clay and limestone",
        type: "MINERAL" as const,
        description: "Additional solid mineral deposits identified alongside the state's oil reserves.",
        economicImportance: "Supports local construction and glass industries.",
        industrialUses: "Glassmaking, construction materials.",
        locationWithinState: "Various LGAs.",
      },
    ],
  },
  {
    id: "NG-ED",
    name: "Edo",
    capital: "Benin City",
    geopoliticalZone: "SOUTH_SOUTH" as const,
    dateCreated: "August 27, 1991",
    population: 3233366,
    landAreaKm2: 17802,
    governorName: "Monday Okpebholo",
    governorProfile:
      "Senator Monday Okpebholo (APC, born 29 August 1970) has served as Governor of Edo State since late 2024, succeeding Godwin Obaseki. A businessman and politician, his administration has emphasized infrastructure development across the state's senatorial districts.",
    history:
      "Edo State was created on 27 August 1991 from the former Bendel State. Its capital, Benin City, is the fourth-largest city in Nigeria and the historic seat of the centuries-old Benin Kingdom, renowned for its royal court and bronze artistry. Its official 2006 census population was 3,233,366.",
    contactAddress: "Edo State Government House, Benin City",
    contactPhone: null,
    contactEmail: null,
    tourismOverview: "Centred on the historic Benin Kingdom, the Oba's Palace, and the legacy of Benin bronze and ivory craftsmanship.",
    touristAttractions: ["Oba's Palace, Benin City", "Benin City walls and moats"],
    agricultureOverview: "Agriculture and forestry remain significant, alongside the state's large onshore natural gas reserves.",
    mainCrops: ["Rubber", "Oil palm", "Cassava", "Cocoa"],
    investmentOverview:
      "Home to the largest onshore gas reserve in Nigeria. Priority sectors include manufacturing, agriculture, forestry, culture and tourism, and technology.",
    keySectors: ["Natural gas", "Rubber & agro-processing", "Manufacturing", "Culture & tourism"],
    infrastructureOverview: "Benin City is the centre of Nigeria's rubber industry, with ongoing infrastructure investment across Edo South, Central, and North senatorial districts.",
    notableInstitutions: ["University of Benin", "Ambrose Alli University"],
    resources: [
      {
        name: "Natural gas",
        type: "MINERAL" as const,
        description: "The largest onshore gas reserve in Nigeria, concentrated in the state's swamp and offshore areas.",
        economicImportance: "A stated priority for industrialization and energy investment.",
        industrialUses: "Power generation, industrial fuel, export.",
        locationWithinState: "Swamp and offshore fields.",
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