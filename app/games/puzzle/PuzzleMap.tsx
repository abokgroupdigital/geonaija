"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import { MapContainer, TileLayer, GeoJSON } from "react-leaflet";
import type { GeoJSON as LeafletGeoJSON, Layer } from "leaflet";
import "leaflet/dist/leaflet.css";

type PuzzleMapProps = {
  solvedNames: string[];
  onStateClick: (name: string) => void;
};

type StateProperties = {
  shapeName?: string;
};

type StateFeature = GeoJSON.Feature<GeoJSON.Geometry, StateProperties>;
type StateLayer = Layer & {
  feature?: StateFeature;
  setStyle: (style: {
    fillColor?: string;
    fillOpacity?: number;
    color?: string;
    weight?: number;
  }) => void;
  on: (handlers: Record<string, () => void>) => void;
};

type StatesGeoJson = GeoJSON.FeatureCollection<GeoJSON.Geometry, StateProperties>;

const UNSOLVED_COLOR = "#9CA3AF";
const SOLVED_COLOR = "#0A5C36";

export default function PuzzleMap({ solvedNames, onStateClick }: PuzzleMapProps) {
  const [statesData, setStatesData] = useState<StatesGeoJson | null>(null);
  const geoJsonRef = useRef<LeafletGeoJSON | null>(null);

  useEffect(() => {
    fetch("/data/nigeria-states.geojson")
      .then((res) => res.json())
      .then(setStatesData)
      .catch((err) => console.error("Failed to load state boundaries:", err));
  }, []);

  useEffect(() => {
    const group = geoJsonRef.current;
    if (!group) return;
    group.eachLayer((layer) => {
      const stateLayer = layer as unknown as StateLayer;
      const name = stateLayer.feature?.properties?.shapeName;
      const solved = name ? solvedNames.includes(name) : false;
      stateLayer.setStyle({
        fillColor: solved ? SOLVED_COLOR : UNSOLVED_COLOR,
        fillOpacity: solved ? 0.7 : 0.4,
        color: "#ffffff",
        weight: 1,
      });
    });
  }, [solvedNames]);

  const onEachFeature = useCallback(
    (feature: StateFeature, layer: StateLayer) => {
      layer.setStyle({ fillColor: UNSOLVED_COLOR, fillOpacity: 0.4, color: "#ffffff", weight: 1 });
      layer.on({
        click: () => {
          const stateName = feature.properties?.shapeName;
          if (stateName) {
            onStateClick(stateName);
          }
        },
      });
    },
    [onStateClick]
  );

  return (
    <MapContainer
      center={[9.082, 8.6753]}
      zoom={6}
      scrollWheelZoom={false}
      style={{ height: "100%", width: "100%", background: "#E8F4EE" }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {statesData && <GeoJSON ref={geoJsonRef} data={statesData} onEachFeature={onEachFeature} />}
    </MapContainer>
  );
}