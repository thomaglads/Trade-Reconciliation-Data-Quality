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
import type { MapMetric } from "./MetricToggle";

export interface MapState {
  id: string;
  name: string;
  center: [number, number];
  production: number;
  latestYear: number | null;
  // Optional metrics overlaid on top of production volume.
  growth?: number;       // % YoY
  decline?: number;      // % 3yr trailing
  consistency?: number;  // 0-100
}

interface LeafletMapProps {
  states: MapState[];
  selectedRegion: string | null;
  onSelect: (region: string) => void;
  metric: MapMetric;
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
  if (Math.abs(n) >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}B`;
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toFixed(0);
}

// Map a normalized metric value (0..1) to a green-amber-red diverging color
// for non-production overlays. Production keeps the per-state palette so
// users can still recognize regions at a glance.
function metricColor(t: number): string {
  // 0 = red, 0.5 = amber, 1 = green
  const clamped = Math.max(0, Math.min(1, t));
  if (clamped < 0.5) {
    // red -> amber
    const k = clamped / 0.5;
    const r = 239;
    const g = Math.round(68 + (158 - 68) * k);
    const b = Math.round(68 + (11 - 68) * k);
    return `rgb(${r}, ${g}, ${b})`;
  }
  // amber -> green
  const k = (clamped - 0.5) / 0.5;
  const r = Math.round(245 + (16 - 245) * k);
  const g = Math.round(158 + (185 - 158) * k);
  const b = Math.round(11 + (129 - 11) * k);
  return `rgb(${r}, ${g}, ${b})`;
}

function readMetric(s: MapState, metric: MapMetric): number {
  switch (metric) {
    case "production": return s.production;
    case "growth": return s.growth ?? 0;
    case "decline": return s.decline ?? 0;
    case "consistency": return s.consistency ?? 0;
  }
}

function metricLabel(metric: MapMetric): string {
  switch (metric) {
    case "production": return "Production";
    case "growth": return "Growth %";
    case "decline": return "Decline %";
    case "consistency": return "Consistency";
  }
}

function formatMetric(metric: MapMetric, v: number): string {
  switch (metric) {
    case "production": return `${formatNum(v)} bbl`;
    case "growth":     return `${v >= 0 ? "+" : ""}${v.toFixed(1)}%`;
    case "decline":    return `${v.toFixed(1)}%`;
    case "consistency":return `${Math.round(v)}/100`;
  }
}

export default function LeafletMap({
  states,
  selectedRegion,
  onSelect,
  metric,
}: LeafletMapProps) {
  const values = states.map((s) => readMetric(s, metric));
  const min = values.length ? Math.min(...values) : 0;
  const max = values.length ? Math.max(...values) : 1;
  const range = max - min || 1;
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
        const value = readMetric(s, metric);
        // Marker size always scales with production volume so the geographic
        // weight stays meaningful regardless of which overlay is active.
        const sizeIntensity = s.production / maxProd;
        const radius = 8 + sizeIntensity * 28;

        const color =
          metric === "production"
            ? REGION_COLORS[s.name] ?? "#f59e0b"
            : metricColor((value - min) / range);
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
                {metricLabel(metric)}: {formatMetric(metric, value)}
                {metric !== "production" && (
                  <>
                    <br />
                    Production: {formatNum(s.production)} bbl
                  </>
                )}
                {s.latestYear ? (
                  <>
                    <br />
                    <span style={{ color: "#9ca3af" }}>({s.latestYear})</span>
                  </>
                ) : null}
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
