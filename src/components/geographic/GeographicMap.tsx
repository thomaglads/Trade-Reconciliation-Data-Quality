"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { MapPin, TrendingUp, TrendingDown, X } from "lucide-react";
import { useEIAData } from "@/hooks/useEIAData";
import { useKPIs } from "@/hooks/useKPIs";
import { useEnergyStore } from "@/stores/useEnergyStore";
import { REGION_COLORS } from "@/lib/geo/regions";
import { DataLoading, DataError } from "@/components/shared/LoadingSpinner";
import type { MapState } from "./LeafletMap";

const LeafletMap = dynamic(() => import("./LeafletMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-text-muted">
      Loading map…
    </div>
  ),
});

const MAP_REGIONS = [
  "Texas", "New Mexico", "North Dakota", "Alaska", "Colorado",
  "Oklahoma", "California", "Wyoming", "Louisiana", "Pennsylvania",
];

function formatNum(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toFixed(0);
}

export default function GeographicMap() {
  const { isLoadingData, dataError } = useEIAData();
  const selectedYear = useEnergyStore((s) => s.selectedYear);
  const selectedRegion = useEnergyStore((s) => s.selectedRegion);
  const setSelectedRegion = useEnergyStore((s) => s.setSelectedRegion);
  const setActiveTab = useEnergyStore((s) => s.setActiveTab);
  const kpis = useKPIs(MAP_REGIONS);

  const [states, setStates] = useState<MapState[]>([]);
  const [mapError, setMapError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/geographic?product=crude")
      .then(async (r) => {
        if (!r.ok) throw new Error(`API ${r.status}`);
        return r.json();
      })
      .then((j) => {
        if (!cancelled) setStates(j.data ?? []);
      })
      .catch((e) => {
        if (!cancelled) setMapError(e.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (dataError) return <DataError error={dataError} />;
  if (isLoadingData) return <DataLoading message="Loading geographic data..." />;

  const sorted = [...kpis].sort(
    (a, b) => b.projectedProduction - a.projectedProduction
  );

  function handleSelect(region: string) {
    setSelectedRegion(selectedRegion === region ? null : region);
  }

  return (
    <div className="space-y-6">
      {selectedRegion && (
        <div className="flex items-center gap-3 rounded-lg border border-accent-blue/30 bg-accent-blue/5 px-4 py-2.5">
          <MapPin size={14} className="text-accent-blue" />
          <span className="text-sm text-text-secondary">
            Filter active:
            <span className="ml-2 font-semibold text-accent-blue">
              {selectedRegion}
            </span>
          </span>
          <span className="text-[11px] text-text-muted">
            (Forecasting & KPI tabs are filtered to this region)
          </span>
          <div className="ml-auto flex gap-2">
            <button
              onClick={() => setActiveTab("forecasting")}
              className="rounded-md bg-accent-blue/15 px-3 py-1 text-[11px] font-semibold text-accent-blue hover:bg-accent-blue/25"
            >
              View Forecast →
            </button>
            <button
              onClick={() => setActiveTab("economics")}
              className="rounded-md bg-accent-amber/15 px-3 py-1 text-[11px] font-semibold text-accent-amber hover:bg-accent-amber/25"
            >
              Well Economics →
            </button>
            <button
              onClick={() => setSelectedRegion(null)}
              className="rounded-md border border-border px-2 py-1 text-text-muted hover:text-text-primary"
            >
              <X size={12} />
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 glass-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-text-muted">
              U.S. Production Regions
            </h3>
            <div className="flex items-center gap-2 text-[10px] text-text-muted">
              <MapPin size={10} className="text-accent-blue" />
              {states.length} states · marker size = production volume
            </div>
          </div>

          <div className="relative h-[500px] overflow-hidden rounded-xl border border-border bg-bg-deep">
            {mapError ? (
              <div className="flex h-full items-center justify-center text-accent-red text-sm">
                Map error: {mapError}
              </div>
            ) : (
              <LeafletMap
                states={states}
                selectedRegion={selectedRegion}
                onSelect={handleSelect}
              />
            )}
          </div>
          <p className="mt-3 text-center text-[10px] text-text-muted">
            Click a marker to filter Forecasting & KPI tabs to that region
          </p>
        </div>

        <div className="glass-card p-5">
          <h3 className="mb-5 text-xs font-semibold uppercase tracking-widest text-text-muted">
            Rankings ({selectedYear})
          </h3>
          <div className="space-y-2">
            {sorted.map((k, i) => {
              const isActive = selectedRegion === k.region;
              return (
                <button
                  key={k.region}
                  onClick={() => handleSelect(k.region)}
                  className={`flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left transition-all ${
                    isActive
                      ? "border-accent-blue/50 bg-accent-blue/10"
                      : "border-border bg-bg-deep hover:border-border-glow"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-[10px] font-bold text-text-muted w-4">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{
                        backgroundColor: REGION_COLORS[k.region] ?? "#00D1FF",
                      }}
                    />
                    <span className="text-sm text-text-primary">{k.region}</span>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-sm font-semibold text-text-primary">
                      {formatNum(k.projectedProduction)}
                    </p>
                    <div className="flex items-center justify-end gap-1">
                      {k.growthRate >= 0 ? (
                        <TrendingUp size={10} className="text-accent-green" />
                      ) : (
                        <TrendingDown size={10} className="text-accent-red" />
                      )}
                      <p
                        className={`font-mono text-[10px] ${
                          k.growthRate >= 0
                            ? "text-accent-green"
                            : "text-accent-red"
                        }`}
                      >
                        {k.growthRate >= 0 ? "+" : ""}
                        {k.growthRate.toFixed(1)}%
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
