"use client";

import { useEffect, useState, useCallback } from "react";
import { MapContainer, TileLayer, GeoJSON } from "react-leaflet";
import type { Path, PathOptions } from "leaflet";
import "leaflet/dist/leaflet.css";

type GameMapProps = {
  target: string;
  onGuess: (name: string, correct: boolean) => void;
};

type StateFeature = GeoJSON.Feature<GeoJSON.Geometry, { shapeName?: string }>;
type StatesData = GeoJSON.FeatureCollection<GeoJSON.Geometry, { shapeName?: string }>;

export default function GameMap({ target, onGuess }: GameMapProps) {
  const [statesData, setStatesData] = useState<StatesData | null>(null);

  useEffect(() => {
    fetch("/data/nigeria-states.geojson")
      .then((res) => res.json())
      .then((data: StatesData) => setStatesData(data))
      .catch((err) => console.error("Failed to load state boundaries:", err));
  }, []);

  const onEachFeature = useCallback(
    (feature: StateFeature, layer: Path) => {
      const name = typeof feature.properties?.shapeName === "string" ? feature.properties.shapeName : "";
      const baseStyle: PathOptions = {
        fillColor: "#0A5C36",
        fillOpacity: 0.55,
        color: "#ffffff",
        weight: 1,
      };

      layer.setStyle(baseStyle);
      layer.on({
        click: () => {
          const correct = name === target;
          layer.setStyle({
            fillColor: correct ? "#22C55E" : "#DC2626",
            fillOpacity: 0.9,
          });
          onGuess(name, correct);
        },
      });
    },
    [target, onGuess]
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
      {statesData && <GeoJSON key={target} data={statesData} onEachFeature={onEachFeature} />}
    </MapContainer>
  );
}