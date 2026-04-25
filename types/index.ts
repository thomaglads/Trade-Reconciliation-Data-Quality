// ── Region & Geography ──────────────────────────────────────────────
export interface Region {
  id: string;
  name: string;
  states: string[];
  center: [number, number]; // [lat, lng]
}

// ── EIA Data ────────────────────────────────────────────────────────
export interface ProductionDataPoint {
  date: string;       // "2023-01" monthly or "2023" annual
  value: number;      // barrels (crude) or MCF (gas)
  region: string;
  product: "crude" | "natural-gas";
}

export interface EIAResponse {
  response: {
    total: number;
    data: Array<{
      period: string;
      "area-name": string;
      value: number;
      "series-description"?: string;
      units?: string;
    }>;
  };
}

// ── Forecasting ─────────────────────────────────────────────────────
export interface RegressionResult {
  slope: number;
  intercept: number;
  rSquared: number;
  standardError: number;
}

export interface ForecastPoint {
  year: number;
  actual?: number;
  forecast?: number;
  upperBound?: number;
  lowerBound?: number;
}

// ── KPIs ────────────────────────────────────────────────────────────
export interface KPISet {
  region: string;
  year: number;
  projectedProduction: number;
  growthRate: number;          // percentage YoY
  revenuePotential: number;    // USD
  declineRate: number;         // percentage (negative = declining)
  consistencyScore: number;    // 0-100 (reliability of production)
  // Filled in by useKPIs() after all regions are computed (percentile rank).
  relativeRank?: number;       // 1-based rank by projectedProduction (1 = highest)
  relativeOf?: number;         // total regions in the cohort
  relativePercentile?: number; // top X% (e.g. 20 = top 20%)
}

// ── AI / Chat ───────────────────────────────────────────────────────
export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  isDataBacked?: boolean;
}

// ── Store ───────────────────────────────────────────────────────────
export type TabId =
  | "production"
  | "forecasting"
  | "kpi"
  | "geographic"
  | "research"
  | "economics";
