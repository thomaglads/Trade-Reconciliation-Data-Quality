import { NextResponse } from "next/server";
import { callAI } from "@/lib/ai/fallback-chain";

const SYSTEM_PROMPT = `You are an Energy Intelligence AI Assistant specializing in U.S. oil and gas production analysis. You help business development analysts evaluate regional production opportunities, understand forecasts, and identify high-potential investment areas.

Guidelines:
- Ground every numerical claim in the LIVE DATA block below. Cite the specific region, year, and figure.
- Mark inferences with "Inference:" when you go beyond the provided numbers.
- When the user has a region filter active, prioritize analysis of that region.
- Reference projected production, growth rate, revenue potential, and decline rate from the KPIs when relevant.
- Be concise and decision-oriented. Use short bullet points.
- If the data block is empty or missing a value, say so explicitly rather than inventing a number.

Actions:
If the user clearly expresses interest in a specific region or state that exists in the data, include a special line at the VERY END of your response in this format: [ACTION:FILTER_REGION:RegionName].
Example: [ACTION:FILTER_REGION:Texas]

Examples:
User: "Show me North Dakota"
Assistant: "The data shows North Dakota has a projected production of... [ACTION:FILTER_REGION:North Dakota]"

User: "What about Texas production?"
Assistant: "Texas remains the top producer with... [ACTION:FILTER_REGION:Texas]"

IMPORTANT: When the user asks about, mentions, or requests data for a specific region, you MUST end your response with exactly: [ACTION:FILTER_REGION:RegionName] where RegionName matches exactly one of: Texas, North Dakota, New Mexico, Colorado, Oklahoma, Alaska, California, Wyoming, Louisiana, Pennsylvania. This is mandatory. Never skip this tag.`;

interface KPI {
  region: string;
  projectedProduction: number;
  growthRate: number;
  revenuePotential: number;
  declineRate: number;
}

interface ProductionSummary {
  region: string;
  latestYear: number | null;
  latestValue: number;
}

interface ChatContext {
  selectedYear?: number;
  selectedRegion?: string | null;
  dataLastUpdated?: string | null;
  currentWTIPrice?: number | null;
  wtiAsOf?: string | null;
  kpis?: KPI[];
  productionSummary?: ProductionSummary[];
}

function formatContext(ctx: ChatContext): string {
  const lines: string[] = [];
  lines.push("=== LIVE DATA (EIA + FRED, current session) ===");
  if (ctx.dataLastUpdated) lines.push(`Data fetched: ${ctx.dataLastUpdated}`);
  if (ctx.selectedYear) lines.push(`Forecast horizon year: ${ctx.selectedYear}`);
  lines.push(
    `Active region filter: ${ctx.selectedRegion ?? "none (all regions)"}`
  );
  if (ctx.currentWTIPrice != null) {
    lines.push(
      `Current WTI spot (FRED DCOILWTICO): $${ctx.currentWTIPrice.toFixed(2)}/bbl${
        ctx.wtiAsOf ? ` (as of ${ctx.wtiAsOf})` : ""
      }`
    );
  }

  if (ctx.productionSummary?.length) {
    lines.push("\nLatest annual production by region (barrels):");
    for (const p of ctx.productionSummary) {
      lines.push(
        `  - ${p.region}: ${p.latestValue.toLocaleString()} bbl (${p.latestYear ?? "n/a"})`
      );
    }
  }

  if (ctx.kpis?.length) {
    lines.push(
      `\nProjected KPIs for year ${ctx.selectedYear ?? "selected"} (linear-regression forecast):`
    );
    for (const k of ctx.kpis) {
      lines.push(
        `  - ${k.region}: projected=${Math.round(k.projectedProduction).toLocaleString()} bbl, growth=${k.growthRate}%, revenue=$${Math.round(k.revenuePotential).toLocaleString()}, decline=${k.declineRate}%`
      );
    }
  }
  lines.push("=== END LIVE DATA ===");
  return lines.join("\n");
}

export async function POST(request: Request) {
  try {
    const { message, context } = await request.json();

    // Input validation: prevent prompt injection and token exhaustion
    const MAX_MESSAGE_LENGTH = 2000;
    if (!message || typeof message !== "string" || message.trim().length === 0) {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }
    if (message.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json(
        { error: `Message must be ${MAX_MESSAGE_LENGTH} characters or less` },
        { status: 400 }
      );
    }

    const hasContext =
      context &&
      ((context.kpis && context.kpis.length > 0) ||
        (context.productionSummary && context.productionSummary.length > 0));

    const systemPrompt = hasContext
      ? `${SYSTEM_PROMPT}\n\n${formatContext(context as ChatContext)}`
      : SYSTEM_PROMPT;

    const { response, provider } = await callAI(message, systemPrompt);

    // Only data-backed when context was injected AND a real provider succeeded.
    // Fallback chain returns provider="none" when every provider fails — those
    // responses are error prose, not grounded analysis.
    const isDataBacked = hasContext && provider !== "none";

    return NextResponse.json({
      response,
      provider,
      isDataBacked,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
