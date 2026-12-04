'use client'

import React, { useState } from 'react'
import nigeria from '@svg-maps/nigeria'

interface NigeriaMapProps {
  selectedState: string | null
  onSelectState: (stateName: string) => void
}

// The SVG package has a couple of known typos/formatting quirks. 
// This function ensures the map clicks perfectly match our database names.
const normalizeStateName = (svgName: string) => {
  if (svgName === 'Plataeu') return 'Plateau'
  if (svgName === 'Cross-River') return 'Cross River'
  return svgName
}

export default function NigeriaMap({ selectedState, onSelectState }: NigeriaMapProps) {
  const [hoveredState, setHoveredState] = useState<string | null>(null)

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden group">
      <div className="flex justify-between items-center mb-6 relative z-10">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Interactive Map
          </h2>
          <p className="text-slate-400 text-xs mt-1">Click a region to reveal facts</p>
        </div>
        <div className="text-right">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">
            {hoveredState || 'Select a state'}
          </p>
        </div>
      </div>

      <div className="relative w-full aspect-[4/3] flex items-center justify-center pb-8">
        {/* Glow effect behind map */}
        <div className="absolute inset-0 bg-emerald-900/10 blur-3xl rounded-full opacity-50 mix-blend-screen transition-opacity group-hover:opacity-100" />
        
        <svg 
          viewBox={nigeria.viewBox}
          className="w-full h-full max-h-[500px] drop-shadow-2xl relative z-10 transition-transform duration-500 hover:scale-[1.01]"
          xmlns="http://www.w3.org/2000/svg"
        >
          {nigeria.locations.map((location) => {
            const stateName = normalizeStateName(location.name)
            const isSelected = selectedState === stateName
            const isHovered = hoveredState === stateName

            return (
              <path
                key={location.id}
                id={location.id}
                name={stateName}
                d={location.path}
                onMouseEnter={() => setHoveredState(stateName)}
                onMouseLeave={() => setHoveredState(null)}
                onClick={() => onSelectState(stateName)}
                strokeWidth={1}
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                className={`
                  cursor-pointer transition-colors duration-300
                  ${isSelected 
                    ? 'fill-emerald-500 stroke-emerald-950' 
                    : isHovered
                      ? 'fill-slate-600 stroke-emerald-400'
                      : 'fill-slate-800 stroke-slate-950'}
                `}
              />
            )
          })}
        </svg>
      </div>
    </div>
  )
}
