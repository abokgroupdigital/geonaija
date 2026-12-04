import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import { notFound } from 'next/navigation'

interface PageProps {
  params: Promise<{ name: string }>
}

export default async function StateDetailPage({ params }: PageProps) {
  const resolvedParams = await params
  const stateName = decodeURIComponent(resolvedParams.name)

  const state = await prisma.state.findFirst({
    where: {
      name: {
        equals: stateName,
      },
    },
  })

  if (!state) {
    notFound()
  }

  // Helper parser for comma-separated fields
  const parseList = (text: string | null) => 
    text ? text.split(',').map(item => item.trim()) : []

  const attractions = parseList(state.touristAttractions)
  const institutions = parseList(state.institutions)
  const investmentOpps = parseList(state.investmentOpps)
  const industries = parseList(state.majorIndustries)

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-12">
      <div className="max-w-5xl mx-auto space-y-8">
        
        {/* Navigation Top */}
        <div className="flex justify-between items-center">
          <Link
            href="/"
            className="inline-flex items-center text-sm font-bold text-emerald-400 hover:text-emerald-300 transition-colors"
          >
            ? Back to Interactive Map
          </Link>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            GeoNaija Knowledge Engine
          </span>
        </div>

        {/* State Banner Header */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 md:p-10 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-bold text-emerald-400 uppercase tracking-widest bg-emerald-950/80 border border-emerald-800/60 px-3 py-1 rounded-full">
              {state.region} Region
            </span>
            {state.governor && (
              <span className="text-xs font-medium text-slate-300 bg-slate-800 border border-slate-700 px-3 py-1 rounded-full">
                Governor: <strong className="text-slate-100">{state.governor}</strong>
              </span>
            )}
          </div>

          <h1 className="text-4xl md:text-6xl font-black text-slate-100 mt-4 tracking-tight">
            {state.name} State
          </h1>
          {state.slogan && (
            <p className="text-lg md:text-2xl text-emerald-300/90 italic mt-2 font-serif">
              &ldquo;{state.slogan}&rdquo;
            </p>
          )}
        </div>

        {/* Executive Stats Bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <span className="text-[11px] uppercase font-bold text-slate-500 tracking-wider">Capital City</span>
            <p className="text-lg font-black text-slate-100 mt-1">{state.capital}</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <span className="text-[11px] uppercase font-bold text-slate-500 tracking-wider">Estimated Population</span>
            <p className="text-lg font-black text-emerald-400 mt-1">
              {state.population ? state.population.toLocaleString() : 'N/A'}
            </p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <span className="text-[11px] uppercase font-bold text-slate-500 tracking-wider">Geopolitical Zone</span>
            <p className="text-lg font-black text-slate-100 mt-1">{state.region}</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <span className="text-[11px] uppercase font-bold text-slate-500 tracking-wider">State Head / Admin</span>
            <p className="text-lg font-black text-slate-100 mt-1 truncate">{state.governor || 'N/A'}</p>
          </div>
        </div>

        {/* Content Section Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main Academic & Historical Column (2 Cols) */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* History Section for Students */}
            <section className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-xl space-y-4">
              <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
                <div className="w-3 h-3 rounded-full bg-amber-500"></div>
                <h2 className="text-2xl font-bold text-slate-100">State History & Origins</h2>
              </div>
              <p className="text-slate-300 leading-relaxed text-sm md:text-base">
                {state.history || state.description || 'Historical archives currently being expanded.'}
              </p>
            </section>

            {/* Culture & Heritage Section */}
            <section className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-xl space-y-4">
              <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
                <div className="w-3 h-3 rounded-full bg-purple-500"></div>
                <h2 className="text-2xl font-bold text-slate-100">Culture & Traditions</h2>
              </div>
              <p className="text-slate-300 leading-relaxed text-sm md:text-base">
                {state.culture || 'Cultural profile being updated.'}
              </p>
            </section>

            {/* Higher Education Institutions */}
            <section className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-xl space-y-4">
              <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
                <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                <h2 className="text-2xl font-bold text-slate-100">Higher Institutions</h2>
              </div>
              {institutions.length > 0 ? (
                <ul className="grid grid-cols-1 gap-2.5">
                  {institutions.map((inst, index) => (
                    <li key={index} className="bg-slate-950 border border-slate-800/80 p-3 rounded-xl text-sm font-medium text-slate-200 flex items-center gap-3">
                      <span className="w-2 h-2 rounded-full bg-blue-400"></span>
                      {inst}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">Information currently being populated.</p>
              )}
            </section>

            {/* Tourist Centers & Landmarks */}
            <section className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-xl space-y-4">
              <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
                <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                <h2 className="text-2xl font-bold text-slate-100">Tourist Centers & Tourism</h2>
              </div>
              {attractions.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {attractions.map((attr, index) => (
                    <span key={index} className="bg-emerald-950/60 border border-emerald-800/60 text-emerald-300 text-xs font-semibold px-3.5 py-2 rounded-xl">
                      ?? {attr}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">Information currently being populated.</p>
              )}
            </section>
          </div>

          {/* Investor Portal Sidebar Column (1 Col) */}
          <div className="space-y-8">
            
            {/* Investment Brief Case */}
            <div className="bg-slate-900 border border-emerald-800/40 rounded-3xl p-6 shadow-2xl space-y-6 relative overflow-hidden">
              <div className="bg-emerald-500/10 text-emerald-400 text-xs font-extrabold uppercase px-3 py-1 rounded-full w-max border border-emerald-500/20">
                ?? Investor Portal
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-100 mb-2">Key Investment Opportunities</h3>
                {investmentOpps.length > 0 ? (
                  <ul className="space-y-2">
                    {investmentOpps.map((opp, idx) => (
                      <li key={idx} className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs text-slate-300 font-medium leading-normal">
                        ? {opp}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-500">Investment data pending state board update.</p>
                )}
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-100 mb-2">Major Economic Sectors</h3>
                {industries.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {industries.map((ind, idx) => (
                      <span key={idx} className="bg-slate-800 text-slate-300 text-[11px] font-semibold px-2.5 py-1 rounded-lg">
                        {ind}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">Sector data pending update.</p>
                )}
              </div>

              <div className="pt-4 border-t border-slate-800">
                <Link
                  href="/quiz"
                  className="block text-center w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 px-4 rounded-xl transition-all text-sm shadow-lg shadow-emerald-950/50"
                >
                  Test Your State Knowledge ?
                </Link>
              </div>
            </div>

          </div>

        </div>
      </div>
    </main>
  )
}
