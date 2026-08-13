import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

const topics = [
  // =========================
  // JSS1 Nigerian History
  // =========================
  {
    subject: "Nigerian History",
    level: "JSS1" as const,
    term: "FIRST" as const,
    week: "1",
    title: "Introduction to History",
    content:
      "Meaning; importance; sources of Nigerian history (oral, written, archaeology, artifacts, traditions).",
  },
  {
    subject: "Nigerian History",
    level: "JSS1" as const,
    term: "FIRST" as const,
    week: "2",
    title: "Nigerian Peoples and Languages",
    content: "Major ethnic groups and their locations; languages and diversity.",
  },
  {
    subject: "Nigerian History",
    level: "JSS1" as const,
    term: "FIRST" as const,
    week: "3",
    title: "Early Settlements in Nigeria",
    content: "Nok culture, Igbo-Ukwu, Ife, Benin.",
  },
  {
    subject: "Nigerian History",
    level: "JSS1" as const,
    term: "FIRST" as const,
    week: "4",
    title: "Origins of Nigerian Societies",
    content: "Myths of origin (Yoruba, Hausa, Igbo, others).",
  },
  {
    subject: "Nigerian History",
    level: "JSS1" as const,
    term: "FIRST" as const,
    week: "6",
    title: "Traditional Political Systems I",
    content: "Yoruba kingdoms (Oyo, Ife); Igbo village democracy.",
  },
  {
    subject: "Nigerian History",
    level: "JSS1" as const,
    term: "FIRST" as const,
    week: "8",
    title: "Traditional Political Systems II",
    content: "Hausa/Fulani emirate system; Kanem-Bornu empire.",
  },
  {
    subject: "Nigerian History",
    level: "JSS1" as const,
    term: "FIRST" as const,
    week: "9",
    title: "Nigerian Art and Culture",
    content: "Traditional art forms; festivals; cultural identity.",
  },
  {
    subject: "Nigerian History",
    level: "JSS1" as const,
    term: "FIRST" as const,
    week: "10",
    title: "Early Trade and Exchange",
    content: "Local trade; trans-Saharan trade; trade routes.",
  },
  {
    subject: "Nigerian History",
    level: "JSS1" as const,
    term: "SECOND" as const,
    week: "1",
    title: "Islam in Nigeria",
    content: "Introduction; spread; impact on society.",
  },
  {
    subject: "Nigerian History",
    level: "JSS1" as const,
    term: "SECOND" as const,
    week: "2",
    title: "Christianity in Nigeria",
    content: "Introduction; spread; impact on society.",
  },
  {
    subject: "Nigerian History",
    level: "JSS1" as const,
    term: "SECOND" as const,
    week: "3",
    title: "European Contact with Nigeria",
    content: "Portuguese arrival; missionaries; traders.",
  },
  {
    subject: "Nigerian History",
    level: "JSS1" as const,
    term: "SECOND" as const,
    week: "4",
    title: "Trans-Atlantic Slave Trade",
    content: "Meaning; causes; effects on Nigeria.",
  },
  {
    subject: "Nigerian History",
    level: "JSS1" as const,
    term: "SECOND" as const,
    week: "6",
    title: "Abolition of Slave Trade",
    content: "Humanitarian movements; British involvement.",
  },
  {
    subject: "Nigerian History",
    level: "JSS1" as const,
    term: "SECOND" as const,
    week: "8",
    title: "Legitimate Trade",
    content: "Palm oil trade; economic effects.",
  },
  {
    subject: "Nigerian History",
    level: "JSS1" as const,
    term: "SECOND" as const,
    week: "9",
    title: "British Conquest of Nigerian Territories",
    content: "Methods of conquest; resistance by Nigerian states.",
  },
  {
    subject: "Nigerian History",
    level: "JSS1" as const,
    term: "SECOND" as const,
    week: "10",
    title: "Amalgamation of 1914",
    content: "Reasons; impact.",
  },
  {
    subject: "Nigerian History",
    level: "JSS1" as const,
    term: "THIRD" as const,
    week: "1",
    title: "Colonial Administration",
    content: "Indirect rule; direct rule; examples in Nigeria.",
  },
  {
    subject: "Nigerian History",
    level: "JSS1" as const,
    term: "THIRD" as const,
    week: "2",
    title: "Reactions to Colonialism I",
    content: "Resistance by Benin, Ekumeku, Satiru.",
  },
  {
    subject: "Nigerian History",
    level: "JSS1" as const,
    term: "THIRD" as const,
    week: "3",
    title: "Reactions to Colonialism II",
    content: "Resistance by Sokoto Caliphate, Tiv, Igbo.",
  },
  {
    subject: "Nigerian History",
    level: "JSS1" as const,
    term: "THIRD" as const,
    week: "4",
    title: "Education in Colonial Nigeria",
    content: "Missionary education; Western schools; effects.",
  },
  {
    subject: "Nigerian History",
    level: "JSS1" as const,
    term: "THIRD" as const,
    week: "6",
    title: "Nationalism in Nigeria I",
    content:
      "Early nationalist leaders (Herbert Macaulay, Nnamdi Azikiwe).",
  },
  {
    subject: "Nigerian History",
    level: "JSS1" as const,
    term: "THIRD" as const,
    week: "8",
    title: "Nationalism in Nigeria II",
    content: "Obafemi Awolowo, Ahmadu Bello, Anthony Enahoro.",
  },
  {
    subject: "Nigerian History",
    level: "JSS1" as const,
    term: "THIRD" as const,
    week: "9",
    title: "Nigerian Newspapers and Nationalism",
    content: "Role of the press in the independence struggle.",
  },
  {
    subject: "Nigerian History",
    level: "JSS1" as const,
    term: "THIRD" as const,
    week: "10",
    title: "Road to Independence",
    content:
      "Constitutional developments (Clifford, Richards, Macpherson, Lyttleton).",
  },

  // =========================
  // JSS1 Social and Citizenship Studies
  // =========================
  {
    subject: "Social and Citizenship Studies",
    level: "JSS1" as const,
    term: "FIRST" as const,
    week: "1",
    title: "Citizenship",
    content:
      "Meaning of citizenship; ways of becoming a citizen; importance of being a good citizen; qualities of a responsible citizen.",
  },
  {
    subject: "Social and Citizenship Studies",
    level: "JSS1" as const,
    term: "FIRST" as const,
    week: "2",
    title: "Rights and Duties of Citizens",
    content:
      "Fundamental human rights; duties and obligations of citizens; relationship between rights and duties; consequences of neglecting civic duties.",
  },
  {
    subject: "Social and Citizenship Studies",
    level: "JSS1" as const,
    term: "FIRST" as const,
    week: "3",
    title: "Family as a Primary Social Group",
    content:
      "Meaning and types of family; roles and responsibilities of family members; importance of family in social development; respect and cooperation within the family.",
  },
  {
    subject: "Social and Citizenship Studies",
    level: "JSS1" as const,
    term: "FIRST" as const,
    week: "4",
    title: "Culture and Identity",
    content:
      "Meaning of culture and identity; elements of culture (language, food, dressing, religion, values); cultural similarities and differences; promoting unity in diversity.",
  },
  {
    subject: "Social and Citizenship Studies",
    level: "JSS1" as const,
    term: "FIRST" as const,
    week: "6",
    title: "Socialization",
    content:
      "Meaning and agents of socialization; family, school, religion, peer group, media as agents; importance of socialization; effects of poor socialization.",
  },
  {
    subject: "Social and Citizenship Studies",
    level: "JSS1" as const,
    term: "FIRST" as const,
    week: "8",
    title: "Social Conflict",
    content:
      "Meaning and causes of social conflict; effects of conflict on individuals and society; ways of resolving conflicts; importance of tolerance and forgiveness.",
  },
  {
    subject: "Social and Citizenship Studies",
    level: "JSS1" as const,
    term: "FIRST" as const,
    week: "9",
    title: "Peace Education",
    content:
      "Meaning and importance of peace; values that promote peace: honesty, fairness, respect; peaceful coexistence in the community; activities that promote peace in schools and society.",
  },
  {
    subject: "Social and Citizenship Studies",
    level: "JSS1" as const,
    term: "FIRST" as const,
    week: "10",
    title: "Conflict Prevention and Resolution",
    content:
      "Meaning of conflict prevention; strategies for preventing conflict; steps in conflict resolution; role of government and community leaders.",
  },
  {
    subject: "Social and Citizenship Studies",
    level: "JSS1" as const,
    term: "SECOND" as const,
    week: "1",
    title: "Environment and Sustainability",
    content:
      "Meaning of environment; importance of caring for the environment; environmental problems (pollution, deforestation, erosion); ways to ensure environmental sustainability.",
  },
  {
    subject: "Social and Citizenship Studies",
    level: "JSS1" as const,
    term: "SECOND" as const,
    week: "2",
    title: "Climate Change",
    content:
      "Meaning of climate change; causes and effects of climate change; role of individuals in reducing climate change; adaptation and mitigation measures.",
  },
  {
    subject: "Social and Citizenship Studies",
    level: "JSS1" as const,
    term: "SECOND" as const,
    week: "3",
    title: "Disaster Risk Reduction",
    content:
      "Meaning of disaster and risk reduction; types of disasters: flood, fire, epidemic; prevention and preparedness; role of government and agencies.",
  },
  {
    subject: "Social and Citizenship Studies",
    level: "JSS1" as const,
    term: "SECOND" as const,
    week: "4",
    title: "Disaster Forecasting and Early Warning Signs",
    content:
      "Meaning of forecasting; importance of early warning systems; identifying early signs of disasters; actions to take during warnings.",
  },
  {
    subject: "Social and Citizenship Studies",
    level: "JSS1" as const,
    term: "SECOND" as const,
    week: "6",
    title: "Environmental Protection",
    content:
      "Meaning and importance of protecting the environment; simple environmental protection practices; government and NGOs involved in environmental protection; community involvement in environmental sanitation.",
  },
  {
    subject: "Social and Citizenship Studies",
    level: "JSS1" as const,
    term: "SECOND" as const,
    week: "8",
    title: "Response to Epidemics",
    content:
      "Meaning of epidemic and pandemic; examples of epidemics (cholera, COVID-19, malaria); causes and prevention; personal and public health measures.",
  },
  {
    subject: "Social and Citizenship Studies",
    level: "JSS1" as const,
    term: "SECOND" as const,
    week: "9",
    title: "Promoting Safety in Our Community",
    content:
      "Meaning and importance of safety; safety rules at home, school, and road; community safety initiatives; reporting unsafe situations.",
  },
  {
    subject: "Social and Citizenship Studies",
    level: "JSS1" as const,
    term: "SECOND" as const,
    week: "10",
    title: "Harmful Traditional Practices",
    content:
      "Meaning and examples: FGM, child marriage, preference for male children; effects on health and society; laws against harmful practices; promoting positive cultural practices.",
  },
  {
    subject: "Social and Citizenship Studies",
    level: "JSS1" as const,
    term: "THIRD" as const,
    week: "1",
    title: "Digital Technologies",
    content:
      "Meaning of digital technology; examples of digital tools: phone, computer, internet; importance of technology in learning and work; responsible use of digital devices.",
  },
  {
    subject: "Social and Citizenship Studies",
    level: "JSS1" as const,
    term: "THIRD" as const,
    week: "2",
    title: "Cyber and Digital Security",
    content:
      "Meaning of cyber security; common online risks: scams, cyberbullying, identity theft; safe online practices; importance of passwords and privacy.",
  },
  {
    subject: "Social and Citizenship Studies",
    level: "JSS1" as const,
    term: "THIRD" as const,
    week: "3",
    title: "Benefits and Ideals of Money",
    content:
      "Meaning and importance of money; characteristics and functions of money; right and wrong ways of acquiring money; dangers of greed and corruption.",
  },
  {
    subject: "Social and Citizenship Studies",
    level: "JSS1" as const,
    term: "THIRD" as const,
    week: "4",
    title: "Financial Risks and Rewards",
    content:
      "Meaning of financial risks and rewards; examples: savings, investment, loans; importance of saving and budgeting; avoiding financial scams and bad habits.",
  },
  {
    subject: "Social and Citizenship Studies",
    level: "JSS1" as const,
    term: "THIRD" as const,
    week: "6",
    title: "Migration",
    content:
      "Meaning and types of migration; causes and effects of migration; internal and international migration; how migration affects society.",
  },
  {
    subject: "Social and Citizenship Studies",
    level: "JSS1" as const,
    term: "THIRD" as const,
    week: "8",
    title: "Smuggling of Migrants and Irregular Migration",
    content:
      "Meaning of smuggling and irregular migration; dangers of irregular migration; legal ways of traveling abroad; government efforts to curb irregular migration.",
  },
  {
    subject: "Social and Citizenship Studies",
    level: "JSS1" as const,
    term: "THIRD" as const,
    week: "9",
    title: "Human Trafficking",
    content:
      "Meaning, causes, and effects of human trafficking; forms of trafficking: labor, sexual, organ harvesting; laws and agencies fighting trafficking (NAPTIP); ways of preventing trafficking and supporting victims.",
  },
  {
    subject: "Social and Citizenship Studies",
    level: "JSS1" as const,
    term: "THIRD" as const,
    week: "10",
    title: "International Relations",
    content:
      "Meaning of international relations; importance of international cooperation; role of Nigeria in global affairs; promoting peace and mutual respect among nations.",
  },

  // =========================
  // SS1 Geography
  // =========================
  {
    subject: "Geography",
    level: "SS1" as const,
    term: "FIRST" as const,
    week: "1",
    title: "Introduction to Geography",
    content: "Meaning, nature, scope, and value of geography.",
  },
  {
    subject: "Geography",
    level: "SS1" as const,
    term: "FIRST" as const,
    week: "2",
    title: "The Earth and Other Planets",
    content: "Characteristics of the Earth, comparison with other planets.",
  },
  {
    subject: "Geography",
    level: "SS1" as const,
    term: "FIRST" as const,
    week: "3",
    title: "Earth's Rotation and Revolution",
    content:
      "Rotation: effects; Revolution: seasons, solstices, equinoxes.",
  },
  {
    subject: "Geography",
    level: "SS1" as const,
    term: "FIRST" as const,
    week: "4",
    title: "Latitudes and Longitudes",
    content: "Definitions, uses in location and time calculation.",
  },
  {
    subject: "Geography",
    level: "SS1" as const,
    term: "FIRST" as const,
    week: "6",
    title: "The Earth's Structure",
    content: "Layers: crust, mantle, core — composition and importance.",
  },
  {
    subject: "Geography",
    level: "SS1" as const,
    term: "FIRST" as const,
    week: "8",
    title: "Rocks",
    content:
      "Types of rocks: igneous, sedimentary, metamorphic; formation and importance.",
  },
  {
    subject: "Geography",
    level: "SS1" as const,
    term: "FIRST" as const,
    week: "9",
    title: "Town/Village",
    content: "Characteristics, similarities and differences.",
  },
  {
    subject: "Geography",
    level: "SS1" as const,
    term: "FIRST" as const,
    week: "10",
    title: "The Local Government Area (LGA)",
    content: "Definition, functions, importance in geography.",
  },
  {
    subject: "Geography",
    level: "SS1" as const,
    term: "SECOND" as const,
    week: "1",
    title: "Mountains",
    content: "Types: block, fold, volcanic; formation and importance.",
  },
  {
    subject: "Geography",
    level: "SS1" as const,
    term: "SECOND" as const,
    week: "2",
    title: "Lowlands",
    content:
      "Types, examples in Nigeria and West Africa, importance.",
  },
  {
    subject: "Geography",
    level: "SS1" as const,
    term: "SECOND" as const,
    week: "3",
    title: "The Environment",
    content: "Meaning, components (physical and human), interactions.",
  },
  {
    subject: "Geography",
    level: "SS1" as const,
    term: "SECOND" as const,
    week: "4",
    title: "Weather",
    content:
      "Meaning, elements of weather, instruments for measurement.",
  },
  {
    subject: "Geography",
    level: "SS1" as const,
    term: "SECOND" as const,
    week: "6",
    title: "Climate I",
    content: "Meaning, elements, factors influencing climate.",
  },
  {
    subject: "Geography",
    level: "SS1" as const,
    term: "SECOND" as const,
    week: "8",
    title: "Nigeria: Location and Position",
    content:
      "Latitudinal and longitudinal extent, boundaries, neighbours.",
  },
  {
    subject: "Geography",
    level: "SS1" as const,
    term: "SECOND" as const,
    week: "9",
    title: "Physical Setting of Nigeria",
    content: "Relief, drainage, vegetation zones.",
  },
  {
    subject: "Geography",
    level: "SS1" as const,
    term: "THIRD" as const,
    week: "1",
    title: "Population of Nigeria",
    content:
      "Size, distribution, density, factors influencing population.",
  },
  {
    subject: "Geography",
    level: "SS1" as const,
    term: "THIRD" as const,
    week: "2",
    title: "Resources of Nigeria",
    content:
      "Types: human and natural; distribution and importance.",
  },
  {
    subject: "Geography",
    level: "SS1" as const,
    term: "THIRD" as const,
    week: "3",
    title: "Basic Concepts in Map Reading",
    content:
      "Scale, direction, symbols, conventional signs.",
  },
  {
    subject: "Geography",
    level: "SS1" as const,
    term: "THIRD" as const,
    week: "4",
    title: "Map Distances",
    content: "Methods of measuring distances on maps.",
  },
  {
    subject: "Geography",
    level: "SS1" as const,
    term: "THIRD" as const,
    week: "6",
    title: "Map Reduction and Enlargement",
    content: "Techniques, practical exercises.",
  },
  {
    subject: "Geography",
    level: "SS1" as const,
    term: "THIRD" as const,
    week: "8",
    title: "Interpretation of Physical and Cultural Features",
    content:
      "Relief, drainage, settlement, transport features.",
  },
  {
    subject: "Geography",
    level: "SS1" as const,
    term: "THIRD" as const,
    week: "9",
    title: "Transportation",
    content:
      "Modes: road, rail, water, air; importance and problems.",
  },

  // =========================
  // SS1 Citizenship and Heritage Studies
  // =========================
  {
    subject: "Citizenship and Heritage Studies",
    level: "SS1" as const,
    term: "FIRST" as const,
    week: "1",
    title: "Introduction to Citizenship & Heritage Studies",
    content:
      "Meaning, scope and importance; differences between citizenship and heritage; relevance to national identity.",
  },
  {
    subject: "Citizenship and Heritage Studies",
    level: "SS1" as const,
    term: "FIRST" as const,
    week: "2",
    title: "Origin of Citizenship",
    content:
      "Birth, registration, naturalization, honorary citizenship.",
  },
  {
    subject: "Citizenship and Heritage Studies",
    level: "SS1" as const,
    term: "FIRST" as const,
    week: "3",
    title: "Rights of Citizens",
    content:
      "Universal human rights; constitutional rights in Nigeria; rights vs privileges.",
  },
  {
    subject: "Citizenship and Heritage Studies",
    level: "SS1" as const,
    term: "FIRST" as const,
    week: "4",
    title: "Duties and Obligations of Citizens",
    content:
      "Civic responsibilities, loyalty, obedience to laws, tax payment.",
  },
  {
    subject: "Citizenship and Heritage Studies",
    level: "SS1" as const,
    term: "FIRST" as const,
    week: "6",
    title: "National Symbols & Their Meanings",
    content:
      "Coat of arms, flag, anthem, pledge, currency, constitution.",
  },
  {
    subject: "Citizenship and Heritage Studies",
    level: "SS1" as const,
    term: "FIRST" as const,
    week: "8",
    title: "Nigerian Heritage",
    content:
      "Cultural heritage (language, dress, festivals); historical heritage (monuments, sites).",
  },
  {
    subject: "Citizenship and Heritage Studies",
    level: "SS1" as const,
    term: "FIRST" as const,
    week: "9",
    title: "Preservation of Nigerian Heritage",
    content:
      "Role of government, communities, families in preservation.",
  },
  {
    subject: "Citizenship and Heritage Studies",
    level: "SS1" as const,
    term: "FIRST" as const,
    week: "10",
    title: "Threats to National Heritage",
    content:
      "Urbanization, globalization, neglect, conflict, corruption.",
  },
  {
    subject: "Citizenship and Heritage Studies",
    level: "SS1" as const,
    term: "SECOND" as const,
    week: "1",
    title: "Citizenship by Law",
    content:
      "Legal frameworks governing citizenship in Nigeria (1999 Constitution).",
  },
  {
    subject: "Citizenship and Heritage Studies",
    level: "SS1" as const,
    term: "SECOND" as const,
    week: "2",
    title: "Rule of Law",
    content:
      "Concept, importance, equality before the law.",
  },
  {
    subject: "Citizenship and Heritage Studies",
    level: "SS1" as const,
    term: "SECOND" as const,
    week: "3",
    title: "Democratic Values",
    content:
      "Freedom, participation, tolerance, accountability.",
  },
  {
    subject: "Citizenship and Heritage Studies",
    level: "SS1" as const,
    term: "SECOND" as const,
    week: "4",
    title: "National Unity & Integration",
    content:
      "Need, benefits, symbols, strategies to promote unity.",
  },
  {
    subject: "Citizenship and Heritage Studies",
    level: "SS1" as const,
    term: "SECOND" as const,
    week: "6",
    title: "Ethnic & Religious Heritage of Nigeria",
    content:
      "Diversity of ethnic groups and religions; respect for plurality.",
  },
  {
    subject: "Citizenship and Heritage Studies",
    level: "SS1" as const,
    term: "SECOND" as const,
    week: "8",
    title: "Interpersonal Relations & Social Harmony",
    content:
      "Peaceful co-existence, tolerance, conflict resolution.",
  },
  {
    subject: "Citizenship and Heritage Studies",
    level: "SS1" as const,
    term: "SECOND" as const,
    week: "9",
    title: "Leadership & Followership",
    content:
      "Qualities of good leaders; duties of followers; examples from Nigerian history.",
  },
  {
    subject: "Citizenship and Heritage Studies",
    level: "SS1" as const,
    term: "SECOND" as const,
    week: "10",
    title: "Corruption & Its Effects on Citizenship",
    content:
      "Meaning, forms, dangers, prevention.",
  },
  {
    subject: "Citizenship and Heritage Studies",
    level: "SS1" as const,
    term: "THIRD" as const,
    week: "1",
    title: "Global Citizenship",
    content:
      "Concept, rights and responsibilities, globalization.",
  },
  {
    subject: "Citizenship and Heritage Studies",
    level: "SS1" as const,
    term: "THIRD" as const,
    week: "2",
    title: "Citizenship Education in Other Countries",
    content:
      "Case studies (USA, UK, Ghana, South Africa).",
  },
  {
    subject: "Citizenship and Heritage Studies",
    level: "SS1" as const,
    term: "THIRD" as const,
    week: "3",
    title: "International Organizations & Citizenship",
    content:
      "UN, AU, ECOWAS, Commonwealth.",
  },
  {
    subject: "Citizenship and Heritage Studies",
    level: "SS1" as const,
    term: "THIRD" as const,
    week: "4",
    title: "Protection of Human Rights",
    content:
      "NHRC, NGOs, judiciary, international courts.",
  },
  {
    subject: "Citizenship and Heritage Studies",
    level: "SS1" as const,
    term: "THIRD" as const,
    week: "6",
    title: "Cultural Exchange & Tourism",
    content:
      "Importance for heritage and economy.",
  },
  {
    subject: "Citizenship and Heritage Studies",
    level: "SS1" as const,
    term: "THIRD" as const,
    week: "8",
    title: "Contemporary Issues in Citizenship",
    content:
      "Migration, digital citizenship, climate change.",
  },
  {
    subject: "Citizenship and Heritage Studies",
    level: "SS1" as const,
    term: "THIRD" as const,
    week: "9",
    title: "Patriotism",
    content:
      "Meaning, importance, ways of showing patriotism.",
  },
  {
    subject: "Citizenship and Heritage Studies",
    level: "SS1" as const,
    term: "THIRD" as const,
    week: "10",
    title: "Civic Participation",
    content:
      "Voting, community service, volunteering.",
  },

  // =========================
  // JSS3 Nigerian History
  // =========================
  {
    subject: "Nigerian History",
    level: "JSS3" as const,
    term: "FIRST" as const,
    week: "1",
    title: "Nigeria in the 21st Century",
    content: "Political, economic, social developments.",
  },
  {
    subject: "Nigerian History",
    level: "JSS3" as const,
    term: "FIRST" as const,
    week: "2",
    title: "Leadership in Contemporary Nigeria",
    content: "Past presidents and their impacts.",
  },
  {
    subject: "Nigerian History",
    level: "JSS3" as const,
    term: "FIRST" as const,
    week: "3",
    title: "Federalism in Nigeria",
    content: "Meaning; challenges of Nigerian federalism.",
  },
  {
    subject: "Nigerian History",
    level: "JSS3" as const,
    term: "FIRST" as const,
    week: "4",
    title: "Constitution of Nigeria",
    content: "1999 Constitution and amendments.",
  },
  {
    subject: "Nigerian History",
    level: "JSS3" as const,
    term: "FIRST" as const,
    week: "6",
    title: "Elections and Electoral Bodies",
    content: "INEC; electoral reforms.",
  },
  {
    subject: "Nigerian History",
    level: "JSS3" as const,
    term: "FIRST" as const,
    week: "8",
    title: "National Security Issues",
    content: "Insurgency, banditry, militancy.",
  },
  {
    subject: "Nigerian History",
    level: "JSS3" as const,
    term: "FIRST" as const,
    week: "9",
    title: "Anti-Corruption Struggles",
    content: "EFCC, ICPC, whistleblowing policy.",
  },
  {
    subject: "Nigerian History",
    level: "JSS3" as const,
    term: "FIRST" as const,
    week: "10",
    title: "Role of Nigeria in Africa",
    content: "Peacekeeping missions; diplomacy.",
  },
  {
    subject: "Nigerian History",
    level: "JSS3" as const,
    term: "SECOND" as const,
    week: "1",
    title: "Nigeria and Globalization",
    content: "ICT, trade, migration.",
  },
  {
    subject: "Nigerian History",
    level: "JSS3" as const,
    term: "SECOND" as const,
    week: "2",
    title: "Nigeria in International Organisations",
    content: "UN, AU, Commonwealth.",
  },
  {
    subject: "Nigerian History",
    level: "JSS3" as const,
    term: "SECOND" as const,
    week: "3",
    title: "Nigeria and Global Peace",
    content: "Peacekeeping contributions.",
  },
  {
    subject: "Nigerian History",
    level: "JSS3" as const,
    term: "SECOND" as const,
    week: "4",
    title: "Human Rights Development in Nigeria",
    content: "Role of NGOs, NHRC.",
  },
  {
    subject: "Nigerian History",
    level: "JSS3" as const,
    term: "SECOND" as const,
    week: "6",
    title: "Political Developments (2011–Present)",
    content: "Elections, transitions, challenges.",
  },
  {
    subject: "Nigerian History",
    level: "JSS3" as const,
    term: "SECOND" as const,
    week: "8",
    title: "Nigerian Youth and Politics",
    content: "Role of youth in governance.",
  },
  {
    subject: "Nigerian History",
    level: "JSS3" as const,
    term: "SECOND" as const,
    week: "9",
    title: "Nigerian Women and Leadership",
    content: "Contributions and challenges.",
  },
  {
    subject: "Nigerian History",
    level: "JSS3" as const,
    term: "SECOND" as const,
    week: "10",
    title: "Challenges Facing Nigeria",
    content: "Poverty, unemployment, insecurity.",
  },
  {
    subject: "Nigerian History",
    level: "JSS3" as const,
    term: "THIRD" as const,
    week: "1",
    title: "National Development Plans",
    content:
      "Vision 2020; Economic Recovery and Growth Plan.",
  },
  {
    subject: "Nigerian History",
    level: "JSS3" as const,
    term: "THIRD" as const,
    week: "2",
    title: "Sustainable Development in Nigeria",
    content: "SDGs; Nigeria's progress.",
  },
  {
    subject: "Nigerian History",
    level: "JSS3" as const,
    term: "THIRD" as const,
    week: "3",
    title: "Corruption and Accountability",
    content:
      "Effects; strategies for combating corruption.",
  },
  {
    subject: "Nigerian History",
    level: "JSS3" as const,
    term: "THIRD" as const,
    week: "4",
    title: "Nigerian Democracy and the Future",
    content: "Prospects of governance.",
  },
  {
    subject: "Nigerian History",
    level: "JSS3" as const,
    term: "THIRD" as const,
    week: "6",
    title: "Nigeria and African Unity",
    content: "Nigeria's role in AU, ECOWAS.",
  },
  {
    subject: "Nigerian History",
    level: "JSS3" as const,
    term: "THIRD" as const,
    week: "8",
    title: "Preparation for BECE",
    content: "Revision of JSS1–3 Nigerian History.",
  },

  // =========================
  // JSS3 Social and Citizenship Studies
  // =========================
  {
    subject: "Social and Citizenship Studies",
    level: "JSS3" as const,
    term: "FIRST" as const,
    week: "1",
    title: "Citizenship Education Recap",
    content: "Revision of key concepts from JSS1–2.",
  },
  {
    subject: "Social and Citizenship Studies",
    level: "JSS3" as const,
    term: "FIRST" as const,
    week: "2",
    title: "Democracy and Human Rights",
    content:
      "Relationship between democracy and human rights.",
  },
  {
    subject: "Social and Citizenship Studies",
    level: "JSS3" as const,
    term: "FIRST" as const,
    week: "3",
    title: "Nigerian Constitution (1999)",
    content:
      "Basic provisions; fundamental objectives.",
  },
  {
    subject: "Social and Citizenship Studies",
    level: "JSS3" as const,
    term: "FIRST" as const,
    week: "4",
    title: "Separation of Powers",
    content:
      "Checks and balances; importance.",
  },
];

async function main() {
  for (const t of topics) {
    await prisma.curriculumTopic.upsert({
      where: {
        subject_level_term_week: {
          subject: t.subject,
          level: t.level,
          term: t.term,
          week: t.week,
        },
      },
      update: t,
      create: t,
    });
  }

  console.log(`Seeded ${topics.length} curriculum topics`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });