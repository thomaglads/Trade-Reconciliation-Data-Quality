import { NextResponse } from "next/server";
import { fetchEIAData, normalizeProductionData } from "@/lib/api/eia-client";
import { REGIONS } from "@/lib/geo/regions";

export async function GET(request: Request) {
  const apiKey = process.env.EIA_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "EIA_API_KEY not configured" },
      { status: 500 }
    );
  }

  const { searchParams } = new URL(request.url);
  const product = (searchParams.get("product") || "crude") as
    | "crude"
    | "natural-gas";

  try {
    const route =
      product === "crude"
        ? "petroleum/crd/crpdn/data/"
        : "natural-gas/prod/sum/data/";

    const facets: Record<string, string[]> = {
      duoarea: [
        "STX", "SNM", "SND", "SAK",
        "SCO", "SOK", "SCA", "SWY", "SLA", "SPA",
        "SUT", "SMT", "SWV", "SKS", "SMS",
      ],
    };
    if (product === "crude") facets.product = ["EPC0"];
    else facets.process = ["FGW"];

    const raw = await fetchEIAData(
      route,
      {
        frequency: "annual",
        data: ["value"],
        facets,
        start: "2000",
        sort: [{ column: "period", direction: "asc" }],
        length: 5000,
      },
      apiKey
    );

    const points = normalizeProductionData(raw, product);

    // Aggregate to latest-year totals per state
    const byRegion = new Map<string, { latestYear: number; total: number }>();
    for (const p of points) {
      const year = parseInt(p.date.substring(0, 4), 10);
      if (isNaN(year)) continue;
      const cur = byRegion.get(p.region);
      if (!cur || year > cur.latestYear) {
        byRegion.set(p.region, { latestYear: year, total: p.value });
      } else if (year === cur.latestYear) {
        cur.total += p.value;
      }
    }

    const states = REGIONS.filter((r) => r.id !== "US")
      .map((r) => {
        const agg = byRegion.get(r.name);
        return {
          id: r.id,
          name: r.name,
          center: r.center,
          latestYear: agg?.latestYear ?? null,
          production: agg?.total ?? 0,
        };
      })
      .filter((s) => s.production > 0);

    return NextResponse.json({
      data: states,
      meta: {
        source: "EIA Open Data API",
        product,
        fetchedAt: new Date().toISOString(),
        count: states.length,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
