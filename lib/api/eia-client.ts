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

export function normalizeProductionData(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  raw: any,
  product: "crude" | "natural-gas"
): ProductionDataPoint[] {
  const items = raw?.response?.data ?? [];
  return items
    .filter(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (d: any) => d.value != null && d.period != null
    )
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .map((d: any) => ({
      date: d.period,
      value: Number(d.value),
      region: normalizeRegionName(d["area-name"] ?? d.areaName ?? ""),
      product,
    }));
}
