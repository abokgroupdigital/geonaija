import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const completeStatesData = [
  // SOUTH WEST
  {
    name: 'Lagos',
    capital: 'Ikeja',
    region: 'South West',
    slogan: 'Centre of Excellence',
    population: 15300000,
    governor: 'Babajide Sanwo-Olu',
    description: 'The economic powerhouse and financial nerve center of West Africa.',
    history: 'Originally an Awori Yoruba settlement called Eko, Lagos grew into a major trans-Atlantic trade port. It served as the capital of Nigeria from amalgamation in 1914 until December 1991.',
    culture: 'Cosmopolitan melting pot with deep Awori and Yoruba heritage. Host to Eyo Festival, Afrobeats culture, and Nollywood film studios.',
    touristAttractions: 'Lekki Conservation Centre, Nike Art Gallery, Badagry Black Heritage Museum, Tarkwa Bay Beach',
    institutions: 'University of Lagos (UNILAG), Lagos State University (LASU), Yaba College of Technology',
    investmentOpps: 'Fintech, Lekki Free Zone Logistics, Commercial Real Estate, Clean Energy, Film Production',
    majorIndustries: 'Financial Services, Telecommunications, Creative Media, Maritime Shipping, Manufacturing'
  },
  {
    name: 'Oyo',
    capital: 'Ibadan',
    region: 'South West',
    slogan: 'Pacesetter State',
    population: 7800000,
    governor: 'Seyi Makinde',
    description: 'Home to Ibadan, historically the largest indigenous city in West Africa.',
    history: 'Direct heir to the historic Oyo Empire which dominated West African trade and military operations during the 17th and 18th centuries.',
    culture: 'Rich Yoruba linguistic and theatrical traditions. Known for traditional drumming, talking drums, and historical monarchy systems.',
    touristAttractions: ' Bower Tower, Mapo Hall, Agodi Gardens, Idere Hills, Cocoa House',
    institutions: 'University of Ibadan (UI), Lead City University, The Polytechnic Ibadan',
    investmentOpps: 'Commercial Agriculture (Cocoa, Cassava processing), Agro-logistics, Urban Real Estate',
    majorIndustries: 'Agriculture, Education, Commerce, Light Manufacturing'
  },
  {
    name: 'Ogun',
    capital: 'Abeokuta',
    region: 'South West',
    slogan: 'Gateway State',
    population: 5200000,
    governor: 'Dapo Abiodun',
    description: 'Nigeria’s premier industrial manufacturing belt bordering Lagos State.',
    history: 'Founded in 1830 by Egba refugees fleeing the collapse of the Oyo Empire. Abeokuta translates to "Under the Rock", referencing Olumo Rock.',
    culture: 'Egba and Yewa Yoruba cultural heritage. Famed for Adire tie-and-dye textile craftsmanship and Egungun festivals.',
    touristAttractions: 'Olumo Rock, Lisabi Sacred Forest, Bilikisu Sungbo Shrine, Omo Forest Reserve',
    institutions: 'Federal University of Agriculture Abeokuta (FUNAAB), Covenant University, Babcock University',
    investmentOpps: 'Industrial Manufacturing Expansion, Commercial Real Estate, Agro-processing Parks',
    majorIndustries: 'Manufacturing, Cement Production, Textiles, Commercial Agriculture'
  },
  {
    name: 'Ondo',
    capital: 'Akure',
    region: 'South West',
    slogan: 'Sunshine State',
    population: 4600000,
    governor: 'Lucky Aiyedatiwa',
    description: 'Nigeria’s largest cocoa producing state with rich bitumen reserves and coastal access.',
    history: 'Home to ancient kingdoms including the Ondo, Owo, and Akure monarchies, renowned for classical bronze and terracotta artifacts.',
    culture: 'Yoruba sub-cultures known for Mare Festival, traditional wood carvings, and rich agricultural heritage.',
    touristAttractions: 'Idanre Hills, Owo Museum of Antiquities, Ebomi Lake, Smoking Hills Golf Resort',
    institutions: 'Federal University of Technology Akure (FUTA), Adekunle Ajasin University',
    investmentOpps: 'Bitumen Extraction, Cocoa Value-Chain Processing, Deep Sea Port Development',
    majorIndustries: 'Cocoa Farming, Bitumen Mining, Oil & Gas, Forestry'
  },
  {
    name: 'Osun',
    capital: 'Osogbo',
    region: 'South West',
    slogan: 'Land of Virtue',
    population: 4700000,
    governor: 'Ademola Adeleke',
    description: 'The spiritual and cultural heartland of Yoruba civilization.',
    history: 'Encompasses Ile-Ife, regarded in Yoruba mythology as the cradle of humanity and ancient bronze casting art.',
    culture: 'UNESCO-recognized Osun-Osogbo Sacred Grove and the annual Osun-Osogbo Festival drawing international tourists.',
    touristAttractions: 'Osun-Osogbo Sacred Grove, Erin-Ijesha Waterfalls, Ife Museum, Kiriji War Site',
    institutions: 'Obafemi Awolowo University (OAU), Osun State University (UNIOSUN), Bowen University',
    investmentOpps: 'Cultural Tourism & Hospitality, Gold Mining, Organic Farming',
    majorIndustries: 'Tourism, Gold Mining, Agriculture, Artisanal Crafts'
  },
  {
    name: 'Ekiti',
    capital: 'Ado-Ekiti',
    region: 'South West',
    slogan: 'Fountain of Knowledge',
    population: 3300000,
    governor: 'Biodun Oyebanji',
    description: 'Renowned for its high concentration of academic professors and scenic geothermal springs.',
    history: 'Carved out of Ondo State in 1996; historically part of the Ekiti Parapo confederacy during 19th-century regional conflicts.',
    culture: 'Distinct Ekiti dialect, rich oral literature, and famous pounded yam culinary tradition.',
    touristAttractions: 'Ikogosi Warm Springs, Arinta Waterfalls, Esa Cave, Omolewa Museum',
    institutions: 'Federal University Oye-Ekiti (FUOYE), Ekiti State University (EKSU), Afe Babalola University',
    investmentOpps: 'Ecotourism & Thermal Spring Resorts, Knowledge-Economy Tech Parks, Commercial Farming',
    majorIndustries: 'Education, Agriculture, Tourism, Civil Service'
  },

  // NORTH WEST
  {
    name: 'Kano',
    capital: 'Kano',
    region: 'North West',
    slogan: 'Centre of Commerce',
    population: 14250000,
    governor: 'Abba Kabir Yusuf',
    description: 'Northern Nigeria’s commercial epicenter with a millenary trading history.',
    history: 'Founded around the 10th century as one of the original Seven Hausa States. Key terminus for trans-Saharan trade routes.',
    culture: 'Deeply rooted Hausa-Fulani culture, celebrated for Durbar festivals with decorated cavalry and traditional indigo dyeing.',
    touristAttractions: 'Ancient Kano City Walls, Emir’s Palace, Kofar Mata Dye Pits, Kurmi Market, Dala Hill',
    institutions: 'Bayero University Kano (BUK), Kano State University of Science and Technology',
    investmentOpps: 'Agro-processing (Groundnuts, Rice milling), Leather manufacturing, Textile assembly',
    majorIndustries: 'Commercial Trading, Agriculture, Leather Goods, Textile Milling'
  },
  {
    name: 'Kaduna',
    capital: 'Kaduna',
    region: 'North West',
    slogan: 'Centre of Learning',
    population: 8200000,
    governor: 'Uba Sani',
    description: 'Historical capital of the former Northern Region and major industrial/military center.',
    history: 'Established in 1913 by Lord Lugard as an administrative center due to its strategic railway junction location.',
    culture: 'Diverse multi-ethnic hub of Hausa, Fulani, Gbagyi, and Southern Kaduna nationalities.',
    touristAttractions: 'Kajuru Castle, Matsirga Waterfalls, Nok Museum, Kamuku National Park',
    institutions: 'Ahmadu Bello University (ABU Zaria), Nigerian Defence Academy (NDA), Kaduna State University',
    investmentOpps: 'Commercial Ginger Processing, Railway Logistics Hubs, Textile Manufacturing',
    majorIndustries: 'Education, Agriculture, Defense Technology, Textiles'
  },
  {
    name: 'Sokoto',
    capital: 'Sokoto',
    region: 'North West',
    slogan: 'Seat of the Caliphate',
    population: 5000000,
    governor: 'Ahmad Aliyu',
    description: 'Spiritual center of Islamic scholarship and seat of the Sultan of Sokoto.',
    history: 'Founded in 1804 by Sheikh Usman dan Fodio as the capital of the historic Sokoto Caliphate.',
    culture: 'Islamic educational traditions, traditional leather tanning, and royal Durbar processions.',
    touristAttractions: 'Sultan of Sokoto Palace, Usman dan Fodio Tomb, Surame Cultural Landscape',
    institutions: 'Usmanu Danfodiyo University Sokoto (UDUS), Sokoto State University',
    investmentOpps: 'Cement Manufacturing, Leather Tanning & Export, Solar Energy Systems',
    majorIndustries: 'Cement Production, Animal Husbandry, Leather Work, Agriculture'
  },

  // NORTH CENTRAL
  {
    name: 'Federal Capital Territory',
    capital: 'Abuja',
    region: 'North Central',
    slogan: 'Centre of Unity',
    population: 3800000,
    governor: 'Nyesom Wike (Minister)',
    description: 'The master-planned federal capital territory and political administrative heart of Nigeria.',
    history: 'Created in 1976 to relocate the capital from Lagos to a central, ethnically neutral location. Officially assumed capital status in 1991.',
    culture: 'National melting pot with diplomatic communities alongside indigenous Gbagyi culture.',
    touristAttractions: 'Zuma Rock, Aso Rock, National Mosque, National Christian Centre, Millennium Park',
    institutions: 'University of Abuja (UNIABUJA), Nile University, Baze University, African Institute of Science',
    investmentOpps: 'Diplomatic Real Estate, Hospitality & Conferences, Tech Incubators, Smart Transit',
    majorIndustries: 'Government Administration, Real Estate, Construction, Hospitality'
  },
  {
    name: 'Plateau',
    capital: 'Jos',
    region: 'North Central',
    slogan: 'Home of Peace and Tourism',
    population: 4200000,
    governor: 'Caleb Mutfwang',
    description: 'Highland plateau region famous for its cool climate, tin mining history, and rock formations.',
    history: 'Evolved as a major tin mining station under British colonial rule, developing into Nigeria’s leading temperate crop center.',
    culture: 'Over 40 distinct ethnic groups including Berom, Afizere, and Anaguta. Known for rich musical and agricultural heritage.',
    touristAttractions: 'Shere Hills, Jos Wildlife Park, Assop Falls, Kurra Falls, National Museum Jos',
    institutions: 'University of Jos (UNIJOS), Plateau State University, Federal College of Forestry',
    investmentOpps: 'Floriculture & Temperate Farming (Strawberries, Irish Potatoes), Mining Processing, Ecotourism',
    majorIndustries: 'Agriculture, Solid Minerals Mining, Tourism, Food Processing'
  },
  {
    name: 'Kogi',
    capital: 'Lokoja',
    region: 'North Central',
    slogan: 'The Confluence State',
    population: 4500000,
    governor: 'Ahmed Usman Ododo',
    description: 'Geographic confluence state where the River Niger and River Benue meet.',
    history: 'Lokoja was the first administrative capital of modern Nigeria where Lord Lugard declared amalgamation in 1914.',
    culture: 'Intersection of Ebira, Igala, and Okun cultures with vibrant masquerade festivals.',
    touristAttractions: 'Confluence of Niger & Benue, Lord Lugard Residence, Mount Patti, Iron Liberty',
    institutions: 'Federal University Lokoja (FULOKOJA), Prince Abubakar Audu University',
    investmentOpps: 'Iron Ore & Steel Processing (Ajaokuta), Inland Waterway Logistics, Commercial Rice Farming',
    majorIndustries: 'Steel Production, Mining, Agriculture, River Transportation'
  },

  // SOUTH SOUTH
  {
    name: 'Rivers',
    capital: 'Port Harcourt',
    region: 'South South',
    slogan: 'Treasure Base of the Nation',
    population: 7500000,
    governor: 'Siminalayi Fubara',
    description: 'Hydrocarbon hub and major industrial shipping center of the Niger Delta.',
    history: 'Port Harcourt was established in 1912 for coal exports. Evolved into Nigeria’s petroleum nerve center after oil discovery in 1956.',
    culture: 'Coastal cultures including Ikwerre, Ijaw, and Ogoni. Famed for seafood cuisine and highlife music.',
    touristAttractions: 'Port Harcourt Pleasure Park, Bonny Island, Isaac Boro Garden, Rivers State Museum',
    institutions: 'University of Port Harcourt (UNIPORT), Rivers State University',
    investmentOpps: 'Petrochemical Processing, Marine Transport, Liquefied Natural Gas (LNG), Seafood Farming',
    majorIndustries: 'Oil & Gas Exploration, Refining, Marine Logistics, Manufacturing'
  },
  {
    name: 'Cross River',
    capital: 'Calabar',
    region: 'South South',
    slogan: 'The People\'s Paradise',
    population: 3800000,
    governor: 'Bassey Otu',
    description: 'Nigeria’s premier ecotourism capital featuring pristine rainforests and coastal reserves.',
    history: 'Calabar was an early European trading port and served as the initial capital of the Oil Rivers Protectorate.',
    culture: 'Efik, Ejagham, and Bekwarra cultures. Celebrated for Calabar Carnival (Africa’s biggest street party) and Ekpe masquerades.',
    touristAttractions: 'Obudu Mountain Resort, Drill Monkey Sanctuary, Calabar Slave Museum, Cross River National Park',
    institutions: 'University of Calabar (UNICAL), Cross River University of Technology',
    investmentOpps: 'Ecotourism & Luxury Hospitality, Cocoa & Oil Palm Cultivation, Renewable Forestry',
    majorIndustries: 'Tourism, Agriculture, Forestry, Maritime Trade'
  },
  {
    name: 'Edo',
    capital: 'Benin City',
    region: 'South South',
    slogan: 'Heartbeat of the Nation',
    population: 4700000,
    governor: 'Monday Okpebholo',
    description: 'Cradle of the historic Benin Empire, renowned worldwide for bronze art.',
    history: 'Seat of the Oba of Benin, one of Africa’s oldest continuous monarchies, famous for the Benin Bronzes and ancient earthworks.',
    culture: 'Edo culture featuring bronze casting on Igun Street, Coral bead traditional attire, and Igue Festival.',
    touristAttractions: 'Royal Palace of Oba of Benin, National Museum Benin, Okomu National Park, Igun Bronze Street',
    institutions: 'University of Benin (UNIBEN), Ambrose Alli University, Edo State University',
    investmentOpps: 'Agro-forestry (Oil Palm, Rubber), Creative Arts Infrastructure, Industrial Parks',
    majorIndustries: 'Oil Palm Farming, Rubber Processing, Arts & Culture, Petroleum'
  },

  // SOUTH EAST
  {
    name: 'Enugu',
    capital: 'Enugu',
    region: 'South East',
    slogan: 'Coal City State',
    population: 4700000,
    governor: 'Peter Mbah',
    description: 'Historic political capital of Eastern Nigeria known for red hills and coal reserves.',
    history: 'Emerged following coal discovery in 1909; served as capital of the former Eastern Region and Republic of Biafra.',
    culture: 'Igbo heartland culture known for Mmanwu masquerades, new yam festivals, and highlife music.',
    touristAttractions: 'Udi Hills, Awhum Waterfall and Cave, Ngwo Pine Forest, Opi Lake Complex',
    institutions: 'University of Nigeria Nsukka (UNN), Enugu State University of Science & Tech (ESUT)',
    investmentOpps: 'Commercial Coal & Solid Minerals Mining, Agro-processing, Tech Innovation Hubs',
    majorIndustries: 'Commerce, Solid Minerals, Education, Information Technology'
  },
  {
    name: 'Anambra',
    capital: 'Awka',
    region: 'South East',
    slogan: 'Light of the Nation',
    population: 5500000,
    governor: 'Charles Soludo',
    description: 'Commercial manufacturing and trading powerhouse housing Onitsha Main Market.',
    history: 'Home to the ancient Nri Kingdom (ad 900), the spiritual foundation of Igbo culture, and Igbo-Ukwu bronze art.',
    culture: 'High-density commercial entrepreneurship, Ofala festivals, and traditional Igbo blacksmithing.',
    touristAttractions: 'Ogbunike Caves, Agulu Lake, Igbo-Ukwu Archaeological Site, Onitsha Niger Bridge',
    institutions: 'Nnamdi Azikiwe University (UNIZIK), Chukwuemeka Odumegwu Ojukwu University',
    investmentOpps: 'Automotive Industrial Parks (Nnewi), Inland Port Logistics, Commercial Warehousing',
    majorIndustries: 'Automotive Assembly, Commercial Trading, Light Manufacturing, Pharmaceuticals'
  },

  // NORTH EAST
  {
    name: 'Adamawa',
    capital: 'Yola',
    region: 'North East',
    slogan: 'Land of Beauty',
    population: 4200000,
    governor: 'Ahmadu Umaru Fintiri',
    description: 'Scenic mountainous state containing Chappal Waddi, Nigeria’s highest elevation point.',
    history: 'Evolved from the 19th-century Fombina Emirate established by Modibbo Adama.',
    culture: 'Fulani, Kilba, and Bwatiye ethnic traditions with colorful fishing and cultural festivals.',
    touristAttractions: 'Chappal Waddi (Gashaka-Gumti), Sukur Cultural Landscape (UNESCO), Mandara Mountains',
    institutions: 'Modibbo Adama University Yola (MAU), American University of Nigeria (AUN)',
    investmentOpps: 'Livestock Value-Chain, Hydroelectric Power Projects, Eco-Mountain Tourism',
    majorIndustries: 'Agriculture, Livestock Rearing, Hydroelectric Energy, Education'
  },
  {
    name: 'Bauchi',
    capital: 'Bauchi',
    region: 'North East',
    slogan: 'Pearl of Tourism',
    population: 6500000,
    governor: 'Bala Mohammed',
    description: 'Northern tourism hub housing West Africa’s premier wildlife park.',
    history: 'Founded in the early 19th century by Yaqub ibn Dadi, the only non-Fulani flag bearer of Usman dan Fodio.',
    culture: 'Hausa, Fulani, and Sayawa heritage known for traditional wrestling and horse riding displays.',
    touristAttractions: 'Yankari National Park, Wikki Warm Springs, Tomb of Abubakar Tafawa Balewa',
    institutions: 'Abubakar Tafawa Balewa University (ATBU), Bauchi State University',
    investmentOpps: 'Eco-Wildlife Hospitality, Commercial Grain Production, Solid Minerals Mining',
    majorIndustries: 'Tourism, Agriculture, Livestock Production, Mining'
  }
]

async function main() {
  console.log('Seeding full data across Nigerian states...')

  for (const s of completeStatesData) {
    await prisma.state.upsert({
      where: { name: s.name },
      update: s,
      create: s
    })
  }

  console.log('Successfully updated database with complete state information!')
}

main()
  .catch((e) => {
    console.error('Seeding error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
