"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import type { Feature as GeoJsonFeature, FeatureCollection, Geometry } from "geojson";
import type { GeoJSON as LeafletGeoJSON, Path } from "leaflet";
import { MapContainer, TileLayer, GeoJSON, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";

type NigeriaMapProps = {
  onStateSelect: (name: string, iso: string) => void;
  onStateHover?: (iso: string) => void;
};

type StateFeatureProperties = {
  shapeName: string;
  shapeISO: string;
  [key: string]: unknown;
};

type StateGeoJson = FeatureCollection<Geometry, StateFeatureProperties>;

function FitToLayer({ layerRef }: { layerRef: { current: LeafletGeoJSON | null } }) {
  const map = useMap();
  useEffect(() => {
    if (layerRef.current) {
      map.fitBounds(layerRef.current.getBounds(), { padding: [16, 16] });
    }
  }, [layerRef, map]);
  return null;
}

export default function NigeriaMap({ onStateSelect, onStateHover }: NigeriaMapProps) {
  const [statesData, setStatesData] = useState<StateGeoJson | null>(null);
  const geoJsonRef = useRef<LeafletGeoJSON | null>(null);

  useEffect(() => {
    fetch("/data/nigeria-states.geojson")
      .then((res) => res.json())
      .then((data) => setStatesData(data))
      .catch((err) => console.error("Failed to load state boundaries:", err));
  }, []);

  const onEachFeature = useCallback(
    (feature: GeoJsonFeature<Geometry, StateFeatureProperties>, layer: Path) => {
      const name = feature.properties.shapeName;
      const iso = feature.properties.shapeISO;

      layer.setStyle({ fillColor: "#0A5C36", fillOpacity: 0.55, color: "#ffffff", weight: 1 });

      layer.on({
        mouseover: () => {
          layer.setStyle({ fillColor: "#D4A017", fillOpacity: 0.85 });
          onStateHover?.(iso);
        },
        mouseout: () => layer.setStyle({ fillColor: "#0A5C36", fillOpacity: 0.55 }),
        click: () => onStateSelect(name, iso),
      });

      layer.bindTooltip(name, { sticky: true });
    },
    [onStateSelect, onStateHover]
  );

  return (
    <MapContainer
      center={[9.082, 8.6753]}
      zoom={6}
      scrollWheelZoom={true}
      style={{ height: "100%", width: "100%", background: "#E8F4EE" }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {statesData && (
        <>
          <GeoJSON ref={geoJsonRef} data={statesData} onEachFeature={onEachFeature} />
          <FitToLayer layerRef={geoJsonRef} />
        </>
      )}
    </MapContainer>
  );
}