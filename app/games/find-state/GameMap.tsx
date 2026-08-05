"use client";

import { useEffect, useState, useCallback } from "react";
import { MapContainer, TileLayer, GeoJSON as LeafletGeoJSON } from "react-leaflet";
import type { GeoJsonObject, Feature } from "geojson";
import type { Path } from "leaflet";
import "leaflet/dist/leaflet.css";

type GameMapProps = {
  target: string;
  onGuess: (name: string, correct: boolean) => void;
};

export default function GameMap({ target, onGuess }: GameMapProps) {
  const [statesData, setStatesData] = useState<GeoJsonObject | null>(null);

  useEffect(() => {
    fetch("/data/nigeria-states.geojson")
      .then((res) => res.json())
      .then(setStatesData)
      .catch((err) => console.error("Failed to load state boundaries:", err));
  }, []);

  const onEachFeature = useCallback(
    (feature: Feature, layer: Path) => {
      const properties = feature.properties as Record<string, unknown> | null;

      if (!properties || !("shapeName" in properties)) {
        return;
      }

      const name = String(properties.shapeName);
      layer.setStyle({ fillColor: "#0A5C36", fillOpacity: 0.55, color: "#ffffff", weight: 1 });
      layer.on({
        click: () => {
          const correct = name === target;
          layer.setStyle({ fillColor: correct ? "#22C55E" : "#DC2626", fillOpacity: 0.9 });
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
      {statesData && <LeafletGeoJSON key={target} data={statesData} onEachFeature={onEachFeature} />}
    </MapContainer>
  );
}