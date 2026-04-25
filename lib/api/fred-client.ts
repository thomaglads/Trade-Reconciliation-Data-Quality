const FRED_BASE = "https://api.stlouisfed.org/fred";

export interface WTIObservation {
  price: number;
  date: string;
}

// Fetches the most recent valid DCOILWTICO (Cushing WTI spot, $/bbl) observation.
// FRED returns "." for missing days (weekends, holidays); skip until we find a number.
export async function fetchLatestWTI(
  apiKey: string
): Promise<WTIObservation | null> {
  const url = new URL(`${FRED_BASE}/series/observations`);
  url.searchParams.set("series_id", "DCOILWTICO");
  url.searchParams.set("api_key", apiKey);
  url.searchParams.set("file_type", "json");
  url.searchParams.set("sort_order", "desc");
  url.searchParams.set("limit", "10");

  const res = await fetch(url.toString(), { next: { revalidate: 3600 } });
  if (!res.ok) {
    throw new Error(`FRED API error: ${res.status} ${res.statusText}`);
  }
  const json = (await res.json()) as {
    observations?: Array<{ date: string; value: string }>;
  };

  for (const o of json.observations ?? []) {
    if (o.value && o.value !== "." && Number.isFinite(Number(o.value))) {
      return { price: Number(o.value), date: o.date };
    }
  }
  return null;
}
