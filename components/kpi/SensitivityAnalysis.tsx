"use client";

import { useMemo } from "react";
import { useEnergyStore } from "@/stores/useEnergyStore";
import { formatMoneyKMB } from "@/lib/charts/theme";

const DECLINE_RATES = [-15, -10, -7, -5, -3, 0, 3, 5, 7, 10];
const WTI_PRICES = [50, 60, 70, 80, 90, 100, 110, 120];

function getRevenue(declineRate: number, wtiPrice: number, baseProduction: number): number {
  const effectiveProduction = baseProduction * (1 + declineRate / 100);
  return Math.max(0, effectiveProduction * wtiPrice);
}

function getCellColor(revenue: number, min: number, max: number): string {
  if (revenue <= 0) return "bg-bg-card text-text-secondary";
  const ratio = (revenue - min) / (max - min);
  if (ratio > 0.7) return "bg-green-900/60 text-green-300";
  if (ratio > 0.4) return "bg-yellow-900/50 text-yellow-200";
  if (ratio > 0.2) return "bg-orange-900/50 text-orange-200";
  return "bg-red-950/70 text-red-300";
}

export default function SensitivityAnalysis() {
  const selectedRegion = useEnergyStore((s) => s.selectedRegion);
  const kpiResults = useEnergyStore((s) => s.kpiResults);
  const wtiPrice = useEnergyStore((s) => s.wtiPrice) ?? 80;

  const baseProduction = useMemo(() => {
    const region = kpiResults.find((k) => k.region === selectedRegion);
    return region?.projectedProduction ?? 50000;
  }, [kpiResults, selectedRegion]);

  const revenueMatrix = useMemo(() => {
    return DECLINE_RATES.map((dr) =>
      WTI_PRICES.map((wp) => getRevenue(dr, wp, baseProduction))
    );
  }, [baseProduction]);

  const minRevenue = useMemo(() => {
    return Math.min(...revenueMatrix.flat().filter((r) => r > 0));
  }, [revenueMatrix]);

  const maxRevenue = useMemo(() => {
    return Math.max(...revenueMatrix.flat());
  }, [revenueMatrix]);

  return (
    <div className="glass-card p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="chart-title mb-0">Sensitivity Analysis</h3>
        <div className="text-[10px] text-text-secondary">
          Revenue = Production × (1 + Decline Rate) × WTI Price
        </div>
      </div>

      {selectedRegion && (
        <div className="mb-4 flex items-center gap-2 rounded-md border border-accent-amber/30 bg-accent-amber/5 px-3 py-1.5 text-[11px] text-text-secondary">
          Region: <span className="font-semibold text-accent-amber">{selectedRegion}</span>
          <span className="mx-2">|</span>
          Base Production: <span className="font-mono">{(baseProduction / 1000).toFixed(0)}K bbl</span>
          <span className="mx-2">|</span>
          Base WTI: <span className="font-mono">${wtiPrice}/bbl</span>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-[11px]">
          <thead>
            <tr>
              <th className="p-2 text-left text-text-secondary">
                Decline Rate ↓ / WTI Price → 
              </th>
              {WTI_PRICES.map((wp) => (
                <th
                  key={wp}
                  className="min-w-[72px] border border-border bg-bg-card p-2 text-center font-mono text-accent-amber"
                >
                  ${wp}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DECLINE_RATES.map((dr, rowIdx) => (
              <tr key={dr}>
                <td className={`border border-border bg-bg-card p-2 font-mono text-right ${dr < 0 ? "text-accent-red" : dr > 0 ? "text-accent-green" : "text-text-primary"}`}>
                  {dr > 0 ? `+${dr}%` : `${dr}%`}
                </td>
                {WTI_PRICES.map((wp, colIdx) => {
                  const revenue = revenueMatrix[rowIdx][colIdx];
                  const color = getCellColor(revenue, minRevenue, maxRevenue);
                  return (
                    <td
                      key={`${dr}-${wp}`}
                      className={`border border-border p-1 text-center font-mono ${color}`}
                    >
                      <div className="flex flex-col items-center">
                        <span>{revenue > 0 ? formatMoneyKMB(revenue) : "N/A"}</span>
                        <span className="text-[9px] text-text-secondary/60">
                          ${Math.round(revenue / 1000)}K
                        </span>
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-end gap-4 text-[10px]">
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-red-950/70" />
          <span className="text-text-secondary">Low</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-orange-900/50" />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-yellow-900/50" />
          <span className="text-text-secondary">Medium</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-green-900/60" />
          <span className="text-text-secondary">High</span>
        </div>
      </div>

      <div className="mt-3 rounded border border-border bg-bg-card p-3">
        <p className="text-[10px] text-text-secondary">
          <span className="font-semibold text-accent-amber">How to read:</span> Rows show decline rates; columns show WTI price scenarios. 
          Each cell shows estimated annual revenue potential. Green cells indicate high-opportunity scenarios; red cells indicate challenging conditions.
        </p>
      </div>
    </div>
  );
}