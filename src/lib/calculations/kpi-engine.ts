import type { KPISet, ForecastPoint } from "@/types";

// Defensive fallback only — used when FRED is unreachable. Live price comes
// from FRED DCOILWTICO via /api/market and is threaded through useKPIs.
const FALLBACK_WTI_PRICE = 75;

export function computeKPIs(
  region: string,
  forecastPoints: ForecastPoint[],
  selectedYear: number,
  wtiPrice: number = FALLBACK_WTI_PRICE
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

  // Decline rate: trailing 3-year average of YoY % change.
  // Computes YoY% at year-2, year-1, and year (each vs. the year before),
  // then averages. Negative = declining basin, positive = growing.
  const valueAt = (y: number): number | null => {
    const p = forecastPoints.find((pt) => pt.year === y);
    return p?.actual ?? p?.forecast ?? null;
  };

  const yoyValues: number[] = [];
  for (const y of [selectedYear - 2, selectedYear - 1, selectedYear]) {
    const cur = valueAt(y);
    const prev = valueAt(y - 1);
    if (cur != null && prev != null && prev > 0) {
      yoyValues.push(((cur - prev) / prev) * 100);
    }
  }
  const declineRate =
    yoyValues.length > 0
      ? yoyValues.reduce((s, v) => s + v, 0) / yoyValues.length
      : 0;

  return {
    region,
    year: selectedYear,
    projectedProduction: projected,
    growthRate: Math.round(growthRate * 100) / 100,
    revenuePotential: Math.round(revenuePotential),
    declineRate: Math.round(declineRate * 100) / 100,
  };
}
