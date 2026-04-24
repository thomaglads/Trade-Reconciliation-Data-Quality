import { NextResponse } from "next/server";
import {
  fetchEIAData,
  normalizeProductionData,
} from "@/lib/api/eia-client";

export async function GET(request: Request) {
  const apiKey = process.env.EIA_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "EIA_API_KEY not configured" },
      { status: 500 }
    );
  }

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

    return NextResponse.json({
      data: normalized,
      meta: {
        source: "EIA Open Data API",
        product,
        fetchedAt: new Date().toISOString(),
        count: normalized.length,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
