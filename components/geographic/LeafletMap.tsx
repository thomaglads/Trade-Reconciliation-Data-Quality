"use client";

import { useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Tooltip,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { REGION_COLORS } from "@/lib/geo/regions";

export interface MapState {
  id: string;
  name: string;
  center: [number, number];
  production: number;
  latestYear: number | null;
}

interface LeafletMapProps {
  states: MapState[];
  selectedRegion: string | null;
  onSelect: (region: string) => void;
}

function FlyToSelected({
  states,
  selectedRegion,
}: {
  states: MapState[];
  selectedRegion: string | null;
}) {
  const map = useMap();
  useEffect(() => {
    if (!selectedRegion) return;
    const target = states.find((s) => s.name === selectedRegion);
    if (target) map.flyTo(target.center, 5, { duration: 0.6 });
  }, [selectedRegion, states, map]);
  return null;
}

function formatNum(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toFixed(0);
}

export default function LeafletMap({
  states,
  selectedRegion,
  onSelect,
}: LeafletMapProps) {
  const maxProd = Math.max(...states.map((s) => s.production), 1);

  return (
    <MapContainer
      center={[39.5, -98.5]}
      zoom={4}
      scrollWheelZoom
      style={{ height: "100%", width: "100%", background: "#0a0d12" }}
      className="rounded-xl"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; CARTO'
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
      />
      <FlyToSelected states={states} selectedRegion={selectedRegion} />

      {states.map((s) => {
        const intensity = s.production / maxProd;
        const radius = 8 + intensity * 28;
        const color = REGION_COLORS[s.name] ?? "#00D1FF";
        const isActive = selectedRegion === s.name;

        return (
          <CircleMarker
            key={s.id}
            center={s.center}
            radius={radius}
            pathOptions={{
              color: isActive ? "#FFFFFF" : color,
              weight: isActive ? 3 : 1.5,
              fillColor: color,
              fillOpacity: 0.55,
            }}
            eventHandlers={{
              click: () => onSelect(s.name),
            }}
          >
            <Tooltip direction="top" offset={[0, -radius]} opacity={1}>
              <div style={{ fontSize: 12, lineHeight: 1.4 }}>
                <strong>{s.name}</strong>
                <br />
                {formatNum(s.production)} bbl
                {s.latestYear ? ` (${s.latestYear})` : ""}
                <br />
                <em style={{ color: "#00D1FF" }}>Click to filter</em>
              </div>
            </Tooltip>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}
