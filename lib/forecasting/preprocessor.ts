import type { ProductionDataPoint } from "@/types";

/**
 * Aggregate monthly production data to annual totals by region.
 * Returns array of [year, totalValue] tuples sorted by year.
 */
export function aggregateToAnnual(
  data: ProductionDataPoint[],
  region: string
): [number, number][] {
  const regionData = data.filter((d) => d.region === region);

  const yearMap = new Map<number, number>();

  for (const d of regionData) {
    // period could be "2023" (annual) or "2023-01" (monthly)
    const year = parseInt(d.date.substring(0, 4), 10);
    if (isNaN(year)) continue;

    const existing = yearMap.get(year) ?? 0;
    yearMap.set(year, existing + d.value);
  }

  return Array.from(yearMap.entries()).sort((a, b) => a[0] - b[0]);
}

/**
 * Get unique region names from production data.
 */
export function getUniqueRegions(data: ProductionDataPoint[]): string[] {
  return [...new Set(data.map((d) => d.region))].sort();
}

/**
 * Interpolate missing years in annual data (linear fill).
 */
export function interpolateMissing(
  points: [number, number][]
): [number, number][] {
  if (points.length < 2) return points;

  const result: [number, number][] = [];
  const minYear = points[0][0];
  const maxYear = points[points.length - 1][0];

  const map = new Map(points);

  for (let y = minYear; y <= maxYear; y++) {
    if (map.has(y)) {
      result.push([y, map.get(y)!]);
    } else {
      // Find nearest known points
      let prevYear = y - 1;
      while (prevYear >= minYear && !map.has(prevYear)) prevYear--;
      let nextYear = y + 1;
      while (nextYear <= maxYear && !map.has(nextYear)) nextYear++;

      if (map.has(prevYear) && map.has(nextYear)) {
        const ratio = (y - prevYear) / (nextYear - prevYear);
        const interpolated =
          map.get(prevYear)! + ratio * (map.get(nextYear)! - map.get(prevYear)!);
        result.push([y, interpolated]);
      }
    }
  }

  return result;
}
