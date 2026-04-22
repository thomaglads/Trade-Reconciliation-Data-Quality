"use client";

import { MapPin, TrendingUp, TrendingDown } from "lucide-react";
import { useEIAData } from "@/hooks/useEIAData";
import { useKPIs } from "@/hooks/useKPIs";
import { useEnergyStore } from "@/stores/useEnergyStore";
import { REGIONS, REGION_COLORS } from "@/lib/geo/regions";
import { DataLoading, DataError } from "@/components/shared/LoadingSpinner";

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
  const kpis = useKPIs(MAP_REGIONS);

  if (dataError) return <DataError error={dataError} />;
  if (isLoadingData) return <DataLoading message="Loading geographic data..." />;

  const sorted = [...kpis].sort(
    (a, b) => b.projectedProduction - a.projectedProduction
  );
  const maxProd = sorted[0]?.projectedProduction ?? 1;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Map area */}
        <div className="lg:col-span-2 glass-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-text-muted">
              U.S. Production Regions
            </h3>
            <div className="flex items-center gap-2 text-[10px] text-text-muted">
              <MapPin size={10} className="text-accent-blue" />
              {sorted.length} regions tracked
            </div>
          </div>

          <div className="relative h-[450px] rounded-xl border border-border bg-bg-deep overflow-hidden">
            <div className="absolute inset-0 grid grid-cols-2 gap-3 p-4 content-start overflow-auto sm:grid-cols-3 lg:grid-cols-4">
              {sorted.map((k, i) => {
                const region = REGIONS.find((r) => r.name === k.region);
                const intensity = k.projectedProduction / maxProd;
                const barColor = REGION_COLORS[k.region] ?? "#00D1FF";

                return (
                  <div
                    key={k.region}
                    className="glass-card-sm glow-border p-3 transition-all hover:scale-[1.03]"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-text-muted">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: barColor }}
                      />
                      <span className="text-xs font-semibold text-text-primary truncate">
                        {k.region}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[10px] text-text-muted">
                      {region?.states.join(", ")}
                    </p>
                    <p className="mt-2 font-mono text-sm font-bold text-accent-blue">
                      {formatNum(k.projectedProduction)}
                      <span className="ml-1 text-[10px] font-normal text-text-muted">
                        bbl
                      </span>
                    </p>
                    <div className="mt-2 h-1 w-full rounded-full bg-bg-elevated">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${intensity * 100}%`,
                          backgroundColor: barColor,
                          boxShadow: `0 0 8px ${barColor}40`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <p className="mt-3 text-center text-[10px] text-text-muted">
            Interactive Leaflet choropleth will replace this view
          </p>
        </div>

        {/* Sidebar ranking */}
        <div className="glass-card p-5">
          <h3 className="mb-5 text-xs font-semibold uppercase tracking-widest text-text-muted">
            Rankings ({selectedYear})
          </h3>
          <div className="space-y-2">
            {sorted.map((k, i) => (
              <div
                key={k.region}
                className="flex items-center justify-between rounded-lg border border-border bg-bg-deep px-3 py-2.5 transition-all hover:border-border-glow"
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
                        k.growthRate >= 0 ? "text-accent-green" : "text-accent-red"
                      }`}
                    >
                      {k.growthRate >= 0 ? "+" : ""}
                      {k.growthRate.toFixed(1)}%
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
