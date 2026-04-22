import { NextResponse } from "next/server";
import { callAI } from "@/lib/ai/fallback-chain";

const SYSTEM_PROMPT = `You are an Energy Intelligence AI Assistant specializing in U.S. oil and gas production analysis. You help business development analysts evaluate regional production opportunities, understand forecasts, and identify high-potential investment areas.

Guidelines:
- Ground your answers in production data when available
- Clearly distinguish between data-backed claims and your own analysis/inference
- When comparing regions, reference specific production figures and growth rates
- Be concise but thorough — analysts need actionable insights
- If you don't have specific data, say so rather than making up numbers
- Format responses with clear headers and bullet points for readability
- Always consider both growth potential and decline risks in your analysis`;

export async function POST(request: Request) {
  try {
    const { message, context } = await request.json();

    if (!message || typeof message !== "string") {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    // Build enhanced prompt with data context if available
    let enhancedPrompt = message;
    if (context) {
      enhancedPrompt = `Context from live EIA data:\n${context}\n\nUser question: ${message}`;
    }

    const { response, provider } = await callAI(enhancedPrompt, SYSTEM_PROMPT);

    return NextResponse.json({
      response,
      provider,
      isDataBacked: !!context,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
