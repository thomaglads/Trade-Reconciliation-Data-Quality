import {
  linearRegression,
  linearRegressionLine,
  rSquared,
  standardDeviation,
} from "simple-statistics";
import type { RegressionResult, ForecastPoint } from "@/types";

/**
 * Run OLS linear regression on annual production data.
 * Returns slope, intercept, R², and standard error.
 */
export function runRegression(
  points: [number, number][] // [year, value]
): RegressionResult {
  if (points.length < 2) {
    return { slope: 0, intercept: 0, rSquared: 0, standardError: 0 };
  }

  const reg = linearRegression(points);
  const line = linearRegressionLine(reg);

  const r2 = rSquared(points, line);

  // Standard error of the estimate
  const residuals = points.map(([x, y]) => y - line(x));
  const se =
    points.length > 2
      ? standardDeviation(residuals)
      : Math.abs(residuals[0] ?? 0);

  return {
    slope: reg.m,
    intercept: reg.b,
    rSquared: Math.max(0, Math.min(1, r2)),
    standardError: se,
  };
}

/**
 * Generate forecast points from regression results.
 * Historical data gets `actual`; future years get `forecast` + confidence band.
 */
export function generateForecast(
  historicalPoints: [number, number][], // [year, value]
  selectedYear: number,
  forecastEndYear: number = 2035
): { points: ForecastPoint[]; regression: RegressionResult } {
  // Only use data up to selected year for training
  const trainingData = historicalPoints.filter(([y]) => y <= selectedYear);

  const regression = runRegression(trainingData);
  const line = (x: number) => regression.slope * x + regression.intercept;

  const result: ForecastPoint[] = [];

  // All historical years (actuals) up to and including selectedYear
  for (const [year, value] of historicalPoints) {
    if (year <= selectedYear) {
      result.push({ year, actual: value });
    }
  }

  // Forecast every year *after the last actual* through forecastEndYear.
  // If selectedYear is beyond the last actual year (e.g. EIA data ends 2025
  // but user selected 2026), the loop still produces a point for selectedYear,
  // which is what computeKPIs needs.
  const lastActualYear =
    trainingData.length > 0
      ? trainingData[trainingData.length - 1][0]
      : selectedYear - 1;

  for (let year = lastActualYear + 1; year <= forecastEndYear; year++) {
    const yearsOut = year - lastActualYear;
    const predicted = Math.max(0, line(year));
    const band = regression.standardError * Math.sqrt(1 + yearsOut * 0.3);

    result.push({
      year,
      forecast: predicted,
      upperBound: predicted + band,
      lowerBound: Math.max(0, predicted - band),
    });
  }

  // Bridge: last actual year also gets forecast=actual so the chart connects
  if (trainingData.length > 0) {
    const last = result.find((p) => p.year === lastActualYear);
    if (last && last.actual != null) last.forecast = last.actual;
  }

  return { points: result, regression };
}
