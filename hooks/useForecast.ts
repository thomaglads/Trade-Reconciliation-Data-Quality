"use client";

import { useMemo } from "react";
import { useEnergyStore } from "@/stores/useEnergyStore";
import { aggregateToAnnual, interpolateMissing } from "@/lib/forecasting/preprocessor";
import { generateForecast } from "@/lib/forecasting/linear-regression";
import type { ForecastPoint, RegressionResult } from "@/types";

interface UseForecastResult {
  points: ForecastPoint[];
  regression: RegressionResult;
}

export function useForecast(region: string): UseForecastResult {
  const productionData = useEnergyStore((s) => s.productionData);
  const selectedYear = useEnergyStore((s) => s.selectedYear);

  return useMemo(() => {
    if (productionData.length === 0) {
      return {
        points: [],
        regression: { slope: 0, intercept: 0, rSquared: 0, standardError: 0 },
      };
    }

    const annual = aggregateToAnnual(productionData, region);
    const filled = interpolateMissing(annual);

    return generateForecast(filled, selectedYear);
  }, [productionData, region, selectedYear]);
}
