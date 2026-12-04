'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { 
  Map, BookOpen, MapPin, Pickaxe, 
  GraduationCap, Briefcase, Users, Trophy, Search, ChevronRight,
  Compass, Utensils, Award, Building,
  LucideIcon
} from 'lucide-react'

// ==========================================
// 1. TYPES & INTERFACES
// ==========================================

interface SectionHeaderProps {
  icon: LucideIcon
  title: string
  subtitle?: string
}

interface ImagePlaceholderProps {
  text: string
  height?: string
  className?: string
}

interface TourismAttraction {
  name: string
  location: string
  description: string
  importance: string
  thingsToDo: string[]
  image: string
}

interface MineralResource {
  name: string
  foundIn: string
  uses: string
  economicImportance: string
  image: string
}

interface EducationalInstitution {
  name: string
  type: string
  courses: string
  image: string
}

interface FamousPerson {
  name: string
  role: string
  bio: string
  image: string
}

// ==========================================
// 2. REUSABLE HELPER COMPONENTS
// ==========================================

const SectionHeader: React.FC<SectionHeaderProps> = ({ icon: Icon, title, subtitle }) => (
  <div className="border-b border-slate-800 pb-4 mb-6">
    <div className="flex items-center gap-3">
      <Icon className="w-8 h-8 text-emerald-400" />
      <h2 className="text-3xl font-black text-slate-100 uppercase tracking-tight">{title}</h2>
    </div>
    {subtitle && <p className="text-slate-400 mt-2 text-sm">{subtitle}</p>}
  </div>
)

const ImagePlaceholder: React.FC<ImagePlaceholderProps> = ({ text, height = "h-64", className = "" }) => (
  <div className={`w-full ${height} bg-slate-900 border-2 border-dashed border-slate-700 rounded-xl flex flex-col items-center justify-center p-6 text-center ${className}`}>
    <span className="text-slate-500 font-mono text-xs uppercase tracking-widest mb-2">Image Asset Placeholder</span>
    <span className="text-slate-300 font-semibold text-sm">{text}</span>
  </div>
)

// ==========================================
// 3. COMPLETE KADUNA DATA EXEMPLAR
// ==========================================

const KADUNA_DATA = {
  name: "Kaduna",
  slogan: "Centre of Learning",
  region: "North West",
  capital: "Kaduna",
  population: "8,252,366 (Est)",
  landArea: "46,053 km²",
  coordinates: "10.52° N, 7.44° E",
  climate: "Tropical Continental (Wet & Dry)",
  identity: {
    heroImage: "[Hero Image: Aerial view of Kaduna city skyline and Ahmadu Bello Way]",
    flag: "[Kaduna State Official Flag / Emblem]",
    mapOutline: "[Detailed Kaduna LGA Map Outline]",
  },
  government: {
    governor: {
      name: "Uba Sani",
      party: "APC",
      assumedOffice: "May 29, 2023",
      previousPosition: "Senator, Kaduna Central (2019–2023)",
      photo: "[Photo: Governor Uba Sani in official attire]"
    },
    deputy: {
      name: "Dr. Hadiza Sabuwa Balarabe",
      party: "APC",
      assumedOffice: "May 29, 2019",
      previousPosition: "Executive Secretary, KSPHCB",
      photo: "[Photo: Deputy Governor Hadiza Balarabe]"
    },
    previousGovernors: ["Nasir Ahmad El-Rufai (2015–2023)", "Mukhtar Ramalan Yero (2012–2015)", "Patrick Yakowa (2010–2012)", "Namadi Sambo (2007–2010)"],
    traditionalInstitutions: "Emir of Zazzau (Mallam Ahmed Nuhu Bamalli), Agwatyap, Chief of Kagoro"
  },
  history: [
    {
      title: "The Story & Name Origin of Kaduna",
      content: "Kaduna was founded by British Governor-General Lord Frederick Lugard in 1913. The name 'Kaduna' is derived from the Hausa plural word for crocodiles, 'Kadduna', due to the abundance of crocodiles that populated the Kaduna River.",
      image: "[Historical Image: Lugard's early settlement or 1920s Kaduna Railway Depot]"
    },
    {
      title: "Capital of the Northern Region",
      content: "From 1917 to 1967, Kaduna served as the administrative capital of Nigeria's Northern Region. Historic venues like Lugard Hall were the center of political decisions shaping modern Nigeria.",
      image: "[Historical Image: Lugard Hall building during the 1960 constitutional conference]"
    }
  ],
  culture: {
    ethnicGroups: "Hausa, Fulani, Gbagyi, Adara, Atyap, Ham (Nok), Bajju",
    languages: "Hausa, English, Tyap, Gbagyi, Hyam",
    festivals: "Tuk Ham Festival, Afan National Festival, Durbar Festival",
    food: "Tuwo Shinkafa with Miyan Kuka, Masa, Suya, Fura da Nono, Kunu",
    artsAndCrafts: "Nok terracotta art heritage, leatherwork, traditional textile weaving"
  },
  tourism: [
    {
      name: "Kajuru Castle",
      location: "Kajuru LGA, Kaduna",
      description: "A luxury medieval-style Bavarian castle built in 1989 on high rocky hills, complete with armory, dungeons, and a crocodile pond.",
      importance: "Iconic architectural landmark driving regional luxury and ecotourism.",
      thingsToDo: ["Guided architectural tours", "Mountain hiking", "Photography", "Weekend getaways"],
      image: "[Large Image: Kajuru Castle perched on the hill top]"
    },
    {
      name: "Matsirga Waterfalls",
      location: "Kafanchan, Jema'a LGA",
      description: "A natural waterfall cascading 30 meters into a gorge, surrounded by thick evergreen foliage and rock formations.",
      importance: "A natural wonder providing eco-tourism opportunities and natural conservation.",
      thingsToDo: ["Picnicking", "Nature walks", "Photography", "Sightseeing"],
      image: "[Large Image: Cascading waters at Matsirga Waterfalls]"
    }
  ] as TourismAttraction[],
  minerals: [
    {
      name: "Gold",
      foundIn: "Birnin Gwari LGA",
      uses: "Jewelry, electronics, aerospace, financial reserves",
      economicImportance: "High foreign exchange potential and key driver of solid mineral investments.",
      image: "[Photo: Raw Gold Ore and extracted gold nuggets]"
    },
    {
      name: "Kaolin",
      foundIn: "Kachia & Zaria LGAs",
      uses: "Ceramics, paper manufacturing, paint, pharmaceuticals",
      economicImportance: "Crucial raw material for domestic processing and manufacturing industries.",
      image: "[Photo: Refined white Kaolin clay deposit]"
    }
  ] as MineralResource[],
  education: [
    {
      name: "Ahmadu Bello University (ABU) Zaria",
      type: "Federal University",
      courses: "Medicine, Engineering, Law, Agriculture, Humanities",
      image: "[Photo: ABU Zaria Main Senate Building and Campus Gate]"
    },
    {
      name: "Nigerian Defence Academy (NDA)",
      type: "Military University",
      courses: "Military Science, Cyber Security, Engineering",
      image: "[Photo: NDA Cadets on parade ground]"
    }
  ] as EducationalInstitution[],
  economy: {
    majorSectors: "Agriculture, Manufacturing, Military Defense, Mining, Commerce",
    agricultureProducts: "Ginger, Maize, Soybeans, Tomatoes, Sorghum, Livestock",
    investmentOpps: "Large-scale agro-processing (ginger extraction), mining operations, inland container depots"
  },
  infrastructure: {
    rail: "Abuja-Kaduna Standard Gauge Railway (Rigasa Terminal)",
    airport: "Kaduna International Airport (KAD)",
    roadNetwork: "Kaduna-Abuja Dual Carriageway, Kaduna-Kano Expressway",
    hospitals: "Barau Dikko Teaching Hospital, Ahmadu Bello University Teaching Hospital (ABUTH)"
  },
  famousPeople: [
    {
      name: "Sir Ahmadu Bello",
      role: "Premier of Northern Nigeria",
      bio: "Sardauna of Sokoto and statesman who spearheaded development, education, and political leadership across Northern Nigeria.",
      image: "[Historical Portrait: Sir Ahmadu Bello]"
    },
    {
      name: "General Martin Luther Agwai",
      role: "Former Chief of Defence Staff",
      bio: "Distinguished military officer and former United Nations / African Union force commander.",
      image: "[Photo: General Martin Luther Agwai in military uniform]"
    }
  ] as FamousPerson[]
}

// ==========================================
// 4. MAIN PAGE COMPONENT
// ==========================================

export default function CompleteStateKnowledgePage() {
  const [searchQuery, setSearchQuery] = useState('')
  const state = KADUNA_DATA

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 selection:bg-emerald-500/30 font-sans">
      
      {/* GLOBAL SEARCH & NAV BAR */}
      <header className="sticky top-0 z-50 bg-slate-950/80 backdrop-blur-md border-b border-slate-800 p-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <Link href="/" className="font-black text-xl text-emerald-400 tracking-tighter shrink-0">
            GeoNaija
          </Link>
          <div className="flex-1 max-w-xl relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input 
              type="text" 
              placeholder={`Search resources, places, or history in ${state.name}... e.g. "Gold"`}
              className="w-full bg-slate-900 border border-slate-700 rounded-full py-2 pl-10 pr-4 text-sm text-slate-100 focus:outline-none focus:border-emerald-500 transition-colors"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 xl:grid-cols-12 gap-8">
        
        {/* SIDEBAR NAVIGATION */}
        <aside className="hidden xl:block xl:col-span-2 space-y-1 sticky top-24 self-start">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Explore {state.name}</div>
          {[
            { name: 'Overview', icon: Map },
            { name: 'Government', icon: Users },
            { name: 'History', icon: BookOpen },
            { name: 'Culture', icon: Utensils },
            { name: 'Tourism', icon: MapPin },
            { name: 'Resources', icon: Pickaxe },
            { name: 'Education', icon: GraduationCap },
            { name: 'Economy', icon: Briefcase },
            { name: 'Geography', icon: Compass },
            { name: 'Infrastructure', icon: Building },
            { name: 'Personalities', icon: Award },
            { name: 'GeoNaija Learning', icon: Trophy },
          ].map((item) => (
            <a key={item.name} href={`#${item.name.toLowerCase().replace(/\s+/g, '-')}`} className="flex items-center gap-3 text-sm font-medium text-slate-400 hover:text-emerald-400 hover:bg-slate-900 px-3 py-2 rounded-lg transition-colors">
              <item.icon className="w-4 h-4" /> {item.name}
            </a>
          ))}
        </aside>

        {/* MAIN CONTENT AREA */}
        <main className="xl:col-span-10 space-y-24 pb-24">
          
          {/* SECTION 1: HERO & VISUAL IDENTITY */}
          <section id="overview" className="space-y-6">
            <ImagePlaceholder text={state.identity.heroImage} height="h-96" className="rounded-3xl border-none bg-slate-900 shadow-2xl" />
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative -mt-20 px-8">
              <div className="bg-slate-900/95 backdrop-blur-xl border border-slate-700 p-6 rounded-2xl shadow-xl flex flex-col items-center text-center">
                <ImagePlaceholder text={state.identity.flag} height="h-24" className="w-24 rounded-full mb-4" />
                <h1 className="text-4xl font-black text-white">{state.name} State</h1>
                <p className="text-emerald-400 font-serif italic mb-4">&ldquo;{state.slogan}&rdquo;</p>
                <div className="flex flex-wrap justify-center gap-2 mt-auto">
                  <span className="bg-slate-800 text-xs px-2.5 py-1 rounded-full text-slate-300">Pop: {state.population}</span>
                  <span className="bg-slate-800 text-xs px-2.5 py-1 rounded-full text-slate-300">{state.landArea}</span>
                </div>
              </div>
              <div className="col-span-2 bg-slate-900/95 backdrop-blur-xl border border-slate-700 p-6 rounded-2xl shadow-xl flex items-center justify-center">
                <ImagePlaceholder text={state.identity.mapOutline} height="h-full" className="border-none bg-transparent" />
              </div>
            </div>
          </section>

          {/* SECTION 2: GOVERNOR & GOVERNMENT */}
          <section id="government" className="scroll-mt-24">
            <SectionHeader icon={Users} title="Governor & Government" subtitle="Executive leadership, past governors, and traditional institutions." />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              {/* Governor */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col sm:flex-row">
                <div className="sm:w-2/5 shrink-0">
                  <ImagePlaceholder text={state.government.governor.photo} height="h-full min-h-[220px]" className="border-none rounded-none" />
                </div>
                <div className="p-6 sm:w-3/5 flex flex-col justify-center">
                  <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-1">Executive Governor</span>
                  <h3 className="text-2xl font-black text-white mb-2">{state.government.governor.name}</h3>
                  <div className="space-y-1 text-sm text-slate-400">
                    <p><strong className="text-slate-300">Party:</strong> {state.government.governor.party}</p>
                    <p><strong className="text-slate-300">In Office:</strong> {state.government.governor.assumedOffice}</p>
                    <p><strong className="text-slate-300">Prior Role:</strong> {state.government.governor.previousPosition}</p>
                  </div>
                </div>
              </div>

              {/* Deputy Governor */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col sm:flex-row">
                <div className="sm:w-2/5 shrink-0">
                  <ImagePlaceholder text={state.government.deputy.photo} height="h-full min-h-[220px]" className="border-none rounded-none" />
                </div>
                <div className="p-6 sm:w-3/5 flex flex-col justify-center">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Deputy Governor</span>
                  <h3 className="text-2xl font-black text-white mb-2">{state.government.deputy.name}</h3>
                  <div className="space-y-1 text-sm text-slate-400">
                    <p><strong className="text-slate-300">Party:</strong> {state.government.deputy.party}</p>
                    <p><strong className="text-slate-300">In Office:</strong> {state.government.deputy.assumedOffice}</p>
                    <p><strong className="text-slate-300">Prior Role:</strong> {state.government.deputy.previousPosition}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl">
                <h4 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-3">Previous Governors</h4>
                <ul className="space-y-2 text-sm text-slate-300">
                  {state.government.previousGovernors.map((gov, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span> {gov}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl">
                <h4 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-3">Traditional Leadership</h4>
                <p className="text-slate-300 text-sm leading-relaxed">{state.government.traditionalInstitutions}</p>
              </div>
            </div>
          </section>

          {/* SECTION 3: HISTORY & ORIGINS */}
          <section id="history" className="scroll-mt-24">
            <SectionHeader icon={BookOpen} title="History & Origins" subtitle="Founding narrative, name origins, and political evolution." />
            
            <div className="space-y-8">
              {state.history.map((hist, idx) => (
                <div key={idx} className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center bg-slate-900 border border-slate-800 p-6 md:p-8 rounded-3xl">
                  <div className={idx % 2 !== 0 ? 'lg:order-2' : ''}>
                    <h3 className="text-2xl font-bold text-white mb-4">{hist.title}</h3>
                    <p className="text-slate-300 leading-relaxed text-base">{hist.content}</p>
                  </div>
                  <div className={idx % 2 !== 0 ? 'lg:order-1' : ''}>
                    <ImagePlaceholder text={hist.image} height="h-72" className="border-slate-700 bg-slate-950" />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* SECTION 4: CULTURE & PEOPLE */}
          <section id="culture" className="scroll-mt-24">
            <SectionHeader icon={Utensils} title="Culture, People & Lifestyle" subtitle="Ethnic composition, cultural festivals, traditional foods, and heritage." />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4">
                <div>
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Ethnic Groups</h4>
                  <p className="text-slate-200 font-medium">{state.culture.ethnicGroups}</p>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Languages Spoken</h4>
                  <p className="text-slate-200 font-medium">{state.culture.languages}</p>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Major Cultural Festivals</h4>
                  <p className="text-slate-200 font-medium">{state.culture.festivals}</p>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4">
                <div>
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Traditional Cuisine</h4>
                  <p className="text-slate-200 font-medium">{state.culture.food}</p>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Arts & Crafts Heritage</h4>
                  <p className="text-slate-200 font-medium">{state.culture.artsAndCrafts}</p>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 5: TOURISM & LANDMARKS */}
          <section id="tourism" className="scroll-mt-24">
            <SectionHeader icon={MapPin} title="Tourism & Landmarks" subtitle="In-depth profiles of historic sites, natural wonders, and eco-resorts." />
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {state.tourism.map((place, idx) => (
                <div key={idx} className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-lg">
                  <ImagePlaceholder text={place.image} height="h-72" className="border-none rounded-none rounded-t-3xl" />
                  <div className="p-8 space-y-4">
                    <div>
                      <h3 className="text-2xl font-black text-white">{place.name}</h3>
                      <p className="text-emerald-400 text-sm font-semibold flex items-center gap-1 mt-1">
                        <MapPin className="w-3.5 h-3.5" /> {place.location}
                      </p>
                    </div>
                    <p className="text-slate-300 text-sm leading-relaxed">{place.description}</p>
                    
                    <div className="bg-slate-950 rounded-xl p-4 border border-slate-800">
                      <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Visitor Activities</h4>
                      <div className="flex flex-wrap gap-2">
                        {place.thingsToDo.map((thing, i) => (
                          <span key={i} className="bg-slate-800 text-slate-300 text-xs px-3 py-1 rounded-lg border border-slate-700">
                            {thing}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* SECTION 6: NATURAL RESOURCES & MINERALS */}
          <section id="resources" className="scroll-mt-24">
            <SectionHeader icon={Pickaxe} title="Natural Resources & Mineral Deposits" subtitle="Geological wealth, location mapping, industrial uses, and economic value." />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {state.minerals.map((mineral, idx) => (
                <div key={idx} className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                  <ImagePlaceholder text={mineral.image} height="h-44" className="mb-6 rounded-xl border-slate-700" />
                  <h3 className="text-xl font-bold text-white mb-2">{mineral.name}</h3>
                  <div className="space-y-2 text-sm text-slate-300">
                    <p><strong className="text-slate-500 text-xs uppercase block">Deposit Locations</strong> {mineral.foundIn}</p>
                    <p><strong className="text-slate-500 text-xs uppercase block">Industrial Uses</strong> {mineral.uses}</p>
                    <p><strong className="text-slate-500 text-xs uppercase block">Economic Value</strong> {mineral.economicImportance}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* SECTION 7: EDUCATION */}
          <section id="education" className="scroll-mt-24">
            <SectionHeader icon={GraduationCap} title="Education & Research Institutions" subtitle="Federal & State Universities, Polytechnics, and specialized academies." />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {state.education.map((inst, idx) => (
                <div key={idx} className="flex flex-col sm:flex-row bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
                  <div className="sm:w-1/3 shrink-0">
                    <ImagePlaceholder text={inst.image} height="h-full min-h-[160px]" className="border-none rounded-none" />
                  </div>
                  <div className="p-6 sm:w-2/3 flex flex-col justify-center">
                    <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest mb-1">{inst.type}</span>
                    <h3 className="text-lg font-bold text-white mb-2">{inst.name}</h3>
                    <p className="text-xs text-slate-400"><strong className="text-slate-300">Core Faculties:</strong> {inst.courses}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* SECTION 8: ECONOMY */}
          <section id="economy" className="scroll-mt-24">
            <SectionHeader icon={Briefcase} title="Economy & Industry" subtitle="Primary economic sectors, agricultural yields, and commercial investment opportunities." />
            
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Key Economic Pillars</h4>
                <p className="text-slate-200 font-medium">{state.economy.majorSectors}</p>
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Major Agricultural Produce</h4>
                <p className="text-slate-200 font-medium">{state.economy.agricultureProducts}</p>
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">High-Yield Investment Opportunities</h4>
                <p className="text-slate-200 font-medium">{state.economy.investmentOpps}</p>
              </div>
            </div>
          </section>

          {/* SECTION 9: GEOGRAPHY */}
          <section id="geography" className="scroll-mt-24">
            <SectionHeader icon={Compass} title="Geography & Demographics" subtitle="Coordinates, climate patterns, land area, and population metrics." />
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl text-center">
                <span className="text-xs font-bold text-slate-500 uppercase block mb-1">Geographic Coordinates</span>
                <span className="text-xl font-bold text-white">{state.coordinates}</span>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl text-center">
                <span className="text-xs font-bold text-slate-500 uppercase block mb-1">Climate Profile</span>
                <span className="text-xl font-bold text-white">{state.climate}</span>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl text-center">
                <span className="text-xs font-bold text-slate-500 uppercase block mb-1">Landmass Area</span>
                <span className="text-xl font-bold text-white">{state.landArea}</span>
              </div>
            </div>
          </section>

          {/* SECTION 10: INFRASTRUCTURE */}
          <section id="infrastructure" className="scroll-mt-24">
            <SectionHeader icon={Building} title="Infrastructure & Transport" subtitle="Railways, airports, highway connectivity, and healthcare facilities." />
            
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase mb-1">Rail Transportation</h4>
                <p className="text-slate-200 text-sm font-medium">{state.infrastructure.rail}</p>
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase mb-1">Aviation Hubs</h4>
                <p className="text-slate-200 text-sm font-medium">{state.infrastructure.airport}</p>
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase mb-1">Arterial Roads</h4>
                <p className="text-slate-200 text-sm font-medium">{state.infrastructure.roadNetwork}</p>
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase mb-1">Tertiary Healthcare</h4>
                <p className="text-slate-200 text-sm font-medium">{state.infrastructure.hospitals}</p>
              </div>
            </div>
          </section>

          {/* SECTION 11: PERSONALITIES */}
          <section id="personalities" className="scroll-mt-24">
            <SectionHeader icon={Award} title="Famous Personalities & Figures" subtitle="Notable historical statesmen, scholars, leaders, and pioneers." />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {state.famousPeople.map((person, idx) => (
                <div key={idx} className="flex flex-col sm:flex-row bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
                  <div className="sm:w-1/3 shrink-0">
                    <ImagePlaceholder text={person.image} height="h-full min-h-[160px]" className="border-none rounded-none" />
                  </div>
                  <div className="p-6 sm:w-2/3 flex flex-col justify-center">
                    <span className="text-xs font-bold text-emerald-400 uppercase mb-1">{person.role}</span>
                    <h3 className="text-xl font-bold text-white mb-2">{person.name}</h3>
                    <p className="text-xs text-slate-300 leading-relaxed">{person.bio}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* SECTION 12: GEONAIJA LEARNING & LIFE SIMULATOR */}
          <section id="geonaija-learning" className="scroll-mt-24">
            <SectionHeader icon={Trophy} title="GeoNaija Learning & Game Engine" subtitle="Curriculum-matched study modules and state-based game modes." />
            
            <div className="bg-linear-to-br from-slate-900 to-emerald-950/30 border border-emerald-900/50 rounded-3xl p-8">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <h3 className="text-xl font-bold text-white">Curriculum Modules</h3>
                  <div className="space-y-3">
                    {[
                      'JSS1–JSS3: Nigerian Physical Geography & Civics', 
                      'SS1–SS3: History, Heritage & State Governance',
                      'Undergraduate: Advanced Economic Research Data'
                    ].map((topic, i) => (
                      <div key={i} className="flex items-center justify-between bg-slate-950/60 border border-slate-800 p-4 rounded-xl cursor-pointer hover:border-emerald-700 transition-colors">
                        <span className="text-sm font-semibold text-slate-200">{topic}</span>
                        <ChevronRight className="w-4 h-4 text-emerald-400" />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-slate-950 border border-emerald-800/50 rounded-2xl p-6 flex flex-col justify-between">
                  <div>
                    <span className="bg-emerald-950 border border-emerald-800 text-emerald-400 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                      Interactive Simulator
                    </span>
                    <h3 className="text-xl font-bold text-white mt-3 mb-2">GeoNaija Life: {state.name} Edition</h3>
                    <p className="text-slate-400 text-sm mb-6">
                      Engage with interactive state quizzes, identify minerals, or simulate state career paths.
                    </p>
                  </div>
                  <button className="bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold py-3 px-4 rounded-xl transition-colors shadow-lg shadow-emerald-950">
                    Launch Interactive Quiz →
                  </button>
                </div>
              </div>
            </div>
          </section>

        </main>
      </div>

      {/* RELATED CONTENT / FOOTER EXPLORER */}
      <footer className="border-t border-slate-900 bg-slate-950 py-12">
        <div className="max-w-7xl mx-auto px-4">
          <h3 className="text-lg font-bold text-white mb-6">Explore More Topics in {state.name}</h3>
          <div className="flex flex-wrap gap-3">
            {['Tourism', 'People', 'Resources', 'Education', 'Government', 'History', 'Culture', 'Quiz Engine'].map((tag, i) => (
              <span key={i} className="cursor-pointer bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 px-4 py-2 rounded-full text-sm font-medium transition-colors">
                {tag}
              </span>
            ))}
          </div>
        </div>
      </footer>
    </div>
  )
}