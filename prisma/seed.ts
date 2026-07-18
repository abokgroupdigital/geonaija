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