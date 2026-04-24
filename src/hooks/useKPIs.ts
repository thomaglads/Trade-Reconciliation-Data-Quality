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

    return regions.map((region) => {
      const annual = aggregateToAnnual(productionData, region);
      const filled = interpolateMissing(annual);
      const { points } = generateForecast(filled, selectedYear);
      return computeKPIs(region, points, selectedYear, wtiPrice ?? undefined);
    });
  }, [productionData, selectedYear, regions, wtiPrice]);
}
