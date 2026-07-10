"use client";

import { useEffect, useState, useCallback, useRef, type RefObject } from "react";
import type { GeoJSON as LeafletGeoJSON } from "leaflet";
import { MapContainer, TileLayer, GeoJSON, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";

type NigeriaMapProps = {
  onStateSelect: (name: string, iso: string) => void;
};

function FitToLayer({ layerRef }: { layerRef: RefObject<LeafletGeoJSON> }) {
  const map = useMap();

  useEffect(() => {
    if (layerRef.current) {
      map.fitBounds(layerRef.current.getBounds(), { padding: [16, 16] });
    }
  }, []);

  return null;
}

export default function NigeriaMap({ onStateSelect }: NigeriaMapProps) {
  const [statesData, setStatesData] = useState<any>(null);
  const geoJsonRef = useRef<LeafletGeoJSON | null>(null);

  useEffect(() => {
    fetch("/data/nigeria-states.geojson")
      .then((res) => res.json())
      .then((data) => setStatesData(data))
      .catch((err) => console.error("Failed to load state boundaries:", err));
  }, []);

  const onEachFeature = useCallback(
    (feature: any, layer: any) => {
      const name = feature.properties.shapeName;
      const iso = feature.properties.shapeISO;

      layer.setStyle({
        fillColor: "#2f5233",
        fillOpacity: 0.75,
        color: "#ede6d6",
        weight: 1,
      });

      layer.on({
        mouseover: () => layer.setStyle({ fillColor: "#c9642c", fillOpacity: 0.9 }),
        mouseout: () => layer.setStyle({ fillColor: "#2f5233", fillOpacity: 0.75 }),
        click: () => onStateSelect(name, iso),
      });

      layer.bindTooltip(name, { sticky: true });
    },
    [onStateSelect]
  );

  return (
    <MapContainer
      center={[9.082, 8.6753]}
      zoom={6}
      scrollWheelZoom={true}
      style={{ height: "100%", width: "100%", background: "#0e1b17" }}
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