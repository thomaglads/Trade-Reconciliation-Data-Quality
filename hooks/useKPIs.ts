"use client";

import { useMemo } from "react";
import { useEnergyStore } from "@/stores/useEnergyStore";
import { aggregateToAnnual, interpolateMissing } from "@/lib/forecasting/preprocessor";
import { generateForecast } from "@/lib/forecasting/linear-regression";
import { computeKPIs } from "@/lib/calculations/kpi-engine";
import type { KPISet } from "@/types";

export function useKPIs(regions: string[]): KPISet[] {
  const productionData = useEnergyStore((s) => s.productionData);
  const selectedYear = useEnergyStore((s) => s.selectedYear);
  const wtiPrice = useEnergyStore((s) => s.wtiPrice);

  return useMemo(() => {
    if (productionData.length === 0) return [];

    const base = regions.map((region) => {
      const annual = aggregateToAnnual(productionData, region);
      const filled = interpolateMissing(annual);
      const { points } = generateForecast(filled, selectedYear);
      return computeKPIs(region, points, selectedYear, wtiPrice ?? undefined);
    });

    // Relative Performance Index: rank each region by projectedProduction
    // within the current cohort, expose rank + percentile so the UI can
    // surface "#3 of 15 (top 20%)".
    const sorted = [...base].sort(
      (a, b) => b.projectedProduction - a.projectedProduction
    );
    const rankByRegion = new Map<string, number>();
    sorted.forEach((k, i) => rankByRegion.set(k.region, i + 1));
    const total = base.length;

    return base.map((k) => {
      const rank = rankByRegion.get(k.region) ?? 0;
      return {
        ...k,
        relativeRank: rank,
        relativeOf: total,
        relativePercentile:
          total > 0 ? Math.round((rank / total) * 100) : undefined,
      };
    });
  }, [productionData, selectedYear, regions, wtiPrice]);
}
