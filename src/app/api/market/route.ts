import { NextResponse } from "next/server";
import {
  fetchEIAData,
  normalizeProductionData,
} from "@/lib/api/eia-client";
import { fetchLatestWTI } from "@/lib/api/fred-client";

export async function GET(request: Request) {
  const apiKey = process.env.EIA_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "EIA_API_KEY not configured" },
      { status: 500 }
    );
  }

  const fredKey = process.env.FRED_API_KEY;
  const { searchParams } = new URL(request.url);
  const product = searchParams.get("product") || "crude";

  try {
    let raw: unknown;

    if (product === "crude") {
      raw = await fetchEIAData("petroleum/crd/crpdn/data/", {
        frequency: "annual",
        data: ["value"],
        facets: {
          duoarea: [
            "SUS", "STX", "SNM", "SND", "SAK",
            "SCO", "SOK", "SCA", "SWY", "SLA", "SPA",
            "SUT", "SMT", "SWV", "SKS", "SMS",
          ],
          product: ["EPC0"],
        },
        start: "2000",
        sort: [{ column: "period", direction: "asc" }],
        length: 5000,
      }, apiKey);
    } else {
      raw = await fetchEIAData("natural-gas/prod/sum/data/", {
        frequency: "annual",
        data: ["value"],
        facets: {
          duoarea: [
            "SUS", "STX", "SNM", "SND", "SAK",
            "SCO", "SOK", "SCA", "SWY", "SLA", "SPA",
            "SUT", "SMT", "SWV", "SKS", "SMS",
          ],
          process: ["FGW"],
        },
        start: "2000",
        sort: [{ column: "period", direction: "asc" }],
        length: 5000,
      }, apiKey);
    }

    const normalized = normalizeProductionData(
      raw,
      product as "crude" | "natural-gas"
    );

    // FRED is best-effort: a failed price fetch must not break production data.
    let wtiPrice: number | null = null;
    let wtiAsOf: string | null = null;
    let wtiError: string | null = null;
    if (fredKey) {
      try {
        const wti = await fetchLatestWTI(fredKey);
        if (wti) {
          wtiPrice = wti.price;
          wtiAsOf = wti.date;
        }
      } catch (e) {
        wtiError = e instanceof Error ? e.message : "FRED fetch failed";
      }
    } else {
      wtiError = "FRED_API_KEY not configured";
    }

    return NextResponse.json({
      data: normalized,
      meta: {
        source: "EIA Open Data API",
        product,
        fetchedAt: new Date().toISOString(),
        count: normalized.length,
        wtiPrice,
        wtiAsOf,
        wtiSource: wtiPrice != null ? "FRED DCOILWTICO" : null,
        wtiError,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
