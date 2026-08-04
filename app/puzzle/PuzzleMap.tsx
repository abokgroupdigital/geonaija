"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import { MapContainer, TileLayer, GeoJSON } from "react-leaflet";
import type { GeoJsonObject, GeoJsonProperties } from "geojson";
import type { GeoJSON as LeafletGeoJSON, Layer, PathOptions } from "leaflet";
import "leaflet/dist/leaflet.css";

type PuzzleMapProps = {
  solvedNames: string[];
  onStateClick: (name: string) => void;
};

type MapFeatureProperties = GeoJsonProperties & {
  shapeName?: string;
};

type MapFeature = {
  properties?: MapFeatureProperties;
};

type MapLayer = Layer & {
  feature?: MapFeature;
  setStyle: (style: PathOptions) => void;
  on: (handlers: { click?: () => void }) => void;
};

const UNSOLVED_COLOR = "#9CA3AF";
const SOLVED_COLOR = "#0A5C36";

export default function PuzzleMap({ solvedNames, onStateClick }: PuzzleMapProps) {
  const [statesData, setStatesData] = useState<GeoJsonObject | null>(null);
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
    group.eachLayer((layer: Layer) => {
      const mapLayer = layer as MapLayer;
      const name = mapLayer.feature?.properties?.shapeName;
      if (!name) return;

      const solved = solvedNames.includes(name);
      mapLayer.setStyle({
        fillColor: solved ? SOLVED_COLOR : UNSOLVED_COLOR,
        fillOpacity: solved ? 0.7 : 0.4,
        color: "#ffffff",
        weight: 1,
      });
    });
  }, [solvedNames]);

  const onEachFeature = useCallback(
    (feature: MapFeature, layer: MapLayer) => {
      const stateName = feature.properties?.shapeName ?? "";

      layer.setStyle({ fillColor: UNSOLVED_COLOR, fillOpacity: 0.4, color: "#ffffff", weight: 1 });
      layer.on({
        click: () => {
          if (stateName) onStateClick(stateName);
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