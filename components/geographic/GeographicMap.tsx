"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { MapPin, TrendingUp, TrendingDown, X } from "lucide-react";
import { useEIAData } from "@/hooks/useEIAData";
import { useKPIs } from "@/hooks/useKPIs";
import { useEnergyStore } from "@/stores/useEnergyStore";
import { REGION_COLORS } from "@/lib/geo/regions";
import { DataLoading, DataError } from "@/components/shared/LoadingSpinner";
import MetricToggle, { type MapMetric } from "./MetricToggle";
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
  if (Math.abs(n) >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}B`;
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
  const [metric, setMetric] = useState<MapMetric>("production");

  const [rawStates, setRawStates] = useState<MapState[]>([]);
  const [mapError, setMapError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/geographic?product=crude")
      .then(async (r) => {
        if (!r.ok) throw new Error(`API ${r.status}`);
        return r.json();
      })
      .then((j) => {
        if (!cancelled) setRawStates(j.data ?? []);
      })
      .catch((e) => {
        if (!cancelled) setMapError(e.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Merge KPI values onto the geographic markers so the overlay toggle has
  // growth / decline / consistency data to color by.
  const states = useMemo<MapState[]>(() => {
    const kpiByRegion = new Map(kpis.map((k) => [k.region, k]));
    return rawStates.map((s) => {
      const k = kpiByRegion.get(s.name);
      return {
        ...s,
        growth: k?.growthRate,
        decline: k?.declineRate,
        consistency: k?.consistencyScore,
      };
    });
  }, [rawStates, kpis]);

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
        <div className="flex items-center gap-3 rounded-lg border border-accent-amber/30 bg-accent-amber/5 px-4 py-2.5">
          <MapPin size={14} className="text-accent-amber" />
          <span className="text-sm text-text-secondary">
            Filter active:
            <span className="ml-2 font-semibold text-accent-amber">
              {selectedRegion}
            </span>
          </span>
          <span className="text-[11px] text-text-secondary">
            (Forecasting & KPI tabs are filtered to this region)
          </span>
          <div className="ml-auto flex gap-2">
            <button
              onClick={() => setActiveTab("forecasting")}
              className="rounded-md bg-accent-amber/15 px-3 py-1 text-[11px] font-semibold text-accent-amber hover:bg-accent-amber/25"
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
            <h3 className="chart-title">U.S. Production Regions</h3>
            <MetricToggle value={metric} onChange={setMetric} />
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
                metric={metric}
              />
            )}
          </div>
          <p className="mt-3 flex items-center justify-center gap-2 text-[10px] text-text-secondary">
            <MapPin size={10} className="text-accent-amber" />
            {states.length} states · marker size = production · color = {metric} · click to filter
          </p>
        </div>

        <div className="glass-card p-5">
          <h3 className="chart-title mb-5">Rankings ({selectedYear})</h3>
          <div className="space-y-2">
            {sorted.map((k, i) => {
              const isActive = selectedRegion === k.region;
              return (
                <button
                  key={k.region}
                  onClick={() => handleSelect(k.region)}
                  className={`flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left transition-all ${
                    isActive
                      ? "border-accent-amber/50 bg-accent-amber/10"
                      : "border-border bg-bg-deep hover:border-accent-amber/30"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-[10px] font-bold text-text-secondary w-4">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{
                        backgroundColor: REGION_COLORS[k.region] ?? "#f59e0b",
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
