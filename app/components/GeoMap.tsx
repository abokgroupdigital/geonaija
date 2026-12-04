// src/app/components/GeoMap.tsx
'use client'

import React from 'react'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'

// TypeScript Interface defining expected props
export interface GeoMapProps {
  selectedState: string | null
  onSelectState: (name: string) => void
}

// Fix missing marker icons in Next.js/Webpack builds
const DefaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
})
L.Marker.prototype.options.icon = DefaultIcon

// Key Nigerian cities/capitals coordinates for interactive demo selection
const STATE_LOCATIONS = [
  { name: 'FCT - Abuja', capital: 'Abuja', coords: [9.0765, 7.3986] as [number, number] },
  { name: 'Lagos State', capital: 'Ikeja', coords: [6.5244, 3.3792] as [number, number] },
  { name: 'Kano State', capital: 'Kano', coords: [12.0022, 8.592] as [number, number] },
  { name: 'Kaduna State', capital: 'Kaduna', coords: [10.5105, 7.4165] as [number, number] },
  { name: 'Rivers State', capital: 'Port Harcourt', coords: [4.8156, 7.0498] as [number, number] },
  { name: 'Enugu State', capital: 'Enugu', coords: [6.4584, 7.5464] as [number, number] }
]

export default function GeoMap({ selectedState, onSelectState }: GeoMapProps) {
  // Coordinates to center map over Nigeria
  const nigeriaCenter: [number, number] = [9.0820, 8.6753]

  return (
    <MapContainer
      center={nigeriaCenter}
      zoom={6}
      scrollWheelZoom={false}
      className="w-full h-125 rounded-2xl z-0 shadow-xl border border-slate-800"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {STATE_LOCATIONS.map((stateItem) => (
        <Marker
          key={stateItem.name}
          position={stateItem.coords}
          eventHandlers={{
            click: () => {
              onSelectState(stateItem.name)
            }
          }}
        >
          <Popup>
            <div className="text-center p-1">
              <h4 className="font-bold text-slate-900">{stateItem.name}</h4>
              <p className="text-xs text-slate-600">Capital: {stateItem.capital}</p>
              <button
                onClick={() => onSelectState(stateItem.name)}
                className="mt-2 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-1 px-2 rounded transition-colors"
              >
                {selectedState === stateItem.name ? 'Selected' : 'Select State'}
              </button>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  )
}