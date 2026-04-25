import type { ProductionDataPoint } from "@/types";

const EIA_BASE = "https://api.eia.gov/v2";

interface EIAQueryParams {
  frequency?: string;
  data?: string[];
  facets?: Record<string, string[]>;
  start?: string;
  end?: string;
  sort?: Array<{ column: string; direction: string }>;
  length?: number;
}

export async function fetchEIAData(
  route: string,
  params: EIAQueryParams,
  apiKey: string
): Promise<unknown> {
  const url = new URL(`${EIA_BASE}/${route}`);
  url.searchParams.set("api_key", apiKey);

  if (params.frequency) url.searchParams.set("frequency", params.frequency);
  if (params.data) {
    for (const d of params.data) url.searchParams.append("data[]", d);
  }
  if (params.facets) {
    for (const [key, values] of Object.entries(params.facets)) {
      for (const v of values) url.searchParams.append(`facets[${key}][]`, v);
    }
  }
  if (params.start) url.searchParams.set("start", params.start);
  if (params.end) url.searchParams.set("end", params.end);
  if (params.sort) {
    for (const s of params.sort) {
      url.searchParams.append("sort[0][column]", s.column);
      url.searchParams.append("sort[0][direction]", s.direction);
    }
  }
  if (params.length) url.searchParams.set("length", String(params.length));

  const res = await fetch(url.toString(), { next: { revalidate: 3600 } });
  if (!res.ok) {
    throw new Error(`EIA API error: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

// EIA returns area-names like "TEXAS" or "USA-NM"; consumers expect display
// names like "Texas" / "New Mexico". This map normalizes both forms.
export const EIA_AREA_TO_REGION: Record<string, string> = {
  TEXAS: "Texas",
  "USA-TX": "Texas",
  "USA-NM": "New Mexico",
  "USA-ND": "North Dakota",
  "USA-AK": "Alaska",
  COLORADO: "Colorado",
  "USA-CO": "Colorado",
  "USA-OK": "Oklahoma",
  CALIFORNIA: "California",
  "USA-CA": "California",
  "USA-WY": "Wyoming",
  "USA-LA": "Louisiana",
  "USA-PA": "Pennsylvania",
  "USA-UT": "Utah",
  "USA-MT": "Montana",
  "USA-WV": "West Virginia",
  "USA-KS": "Kansas",
  "USA-MS": "Mississippi",
  UTAH: "Utah",
  MONTANA: "Montana",
  "WEST VIRGINIA": "West Virginia",
  KANSAS: "Kansas",
  MISSISSIPPI: "Mississippi",
  "U.S.": "U.S.",
  USA: "U.S.",
};

function normalizeRegionName(raw: string): string {
  if (!raw) return "Unknown";
  return EIA_AREA_TO_REGION[raw] ?? raw;
}

// EIA returns crude oil production in `units: "MBBL"` (thousand barrels).
// We scale by 1000 here so every downstream consumer (charts, KPIs, revenue)
// operates in barrels and dollars — single source of truth for units.
// We also filter out the per-day rate series ("MBBL/D") so the same query
// doesn't double-count the annual total + the daily rate as if they were
// independent regions.
export function normalizeProductionData(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  raw: any,
  product: "crude" | "natural-gas"
): ProductionDataPoint[] {
  const items = raw?.response?.data ?? [];
  return items
    .filter(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (d: any) => {
        if (d.value == null || d.period == null) return false;
        const u = String(d.units ?? "").toUpperCase();
        // Drop daily-rate series; keep annual totals.
        if (u.endsWith("/D")) return false;
        return true;
      }
    )
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .map((d: any) => {
      const u = String(d.units ?? "").toUpperCase();
      // MBBL = thousand barrels; MMCF = million cubic feet (gas).
      // Scale to base units (bbl / cf) so KPI math is unit-correct.
      const scale = u === "MBBL" ? 1000 : u === "MMCF" ? 1_000_000 : 1;
      return {
        date: d.period,
        value: Number(d.value) * scale,
        region: normalizeRegionName(d["area-name"] ?? d.areaName ?? ""),
        product,
      };
    });
}
