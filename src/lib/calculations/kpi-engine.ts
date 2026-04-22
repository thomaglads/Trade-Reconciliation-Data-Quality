import type { KPISet, ForecastPoint } from "@/types";

const DEFAULT_WTI_PRICE = 75; // USD per barrel — reasonable 2024 assumption

/**
 * Compute all KPIs for a given region from its forecast data.
 */
export function computeKPIs(
  region: string,
  forecastPoints: ForecastPoint[],
  selectedYear: number,
  wtiPrice: number = DEFAULT_WTI_PRICE
): KPISet {
  const targetPoint = forecastPoints.find((p) => p.year === selectedYear);
  const prevPoint = forecastPoints.find((p) => p.year === selectedYear - 1);

  const projected = targetPoint?.forecast ?? targetPoint?.actual ?? 0;
  const previous = prevPoint?.forecast ?? prevPoint?.actual ?? 0;

  // Growth rate: YoY percentage change
  const growthRate =
    previous > 0 ? ((projected - previous) / previous) * 100 : 0;

  // Revenue potential: production × WTI price (thousand barrels × price)
  const revenuePotential = projected * wtiPrice;

  // Decline rate: look at trailing 3-year trend
  const trailingYears = forecastPoints
    .filter(
      (p) =>
        p.year >= selectedYear - 3 &&
        p.year <= selectedYear &&
        (p.actual ?? p.forecast) != null
    )
    .map((p) => p.actual ?? p.forecast ?? 0);

  let declineRate = 0;
  if (trailingYears.length >= 2) {
    const first = trailingYears[0];
    const last = trailingYears[trailingYears.length - 1];
    declineRate = first > 0 ? ((last - first) / first) * 100 : 0;
  }

  return {
    region,
    year: selectedYear,
    projectedProduction: projected,
    growthRate: Math.round(growthRate * 100) / 100,
    revenuePotential: Math.round(revenuePotential),
    declineRate: Math.round(declineRate * 100) / 100,
  };
}
