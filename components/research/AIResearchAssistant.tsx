"use client";

import { useState } from "react";
import { BrainCircuit, Send, Sparkles, Database, ArrowRight } from "lucide-react";
import { useEnergyStore } from "@/stores/useEnergyStore";
import { useEIAData } from "@/hooks/useEIAData";
import { useKPIs } from "@/hooks/useKPIs";

const CONTEXT_REGIONS = [
  "Texas", "New Mexico", "North Dakota", "Alaska", "Colorado",
  "Oklahoma", "California", "Wyoming", "Louisiana", "Pennsylvania",
];

const SUGGESTED_PROMPTS = [
  {
    text: "Compare Texas vs North Dakota for 2028",
    category: "Compare",
  },
  {
    text: "Which regions show the strongest growth potential?",
    category: "Analyze",
  },
  {
    text: "Summarize production outlook for the Permian Basin",
    category: "Research",
  },
  {
    text: "Why is Alaska production declining?",
    category: "Investigate",
  },
  {
    text: "Top 3 regions for revenue potential?",
    category: "Rank",
  },
];

export default function AIResearchAssistant() {
  useEIAData();
  const chatMessages = useEnergyStore((s) => s.chatMessages);
  const addChatMessage = useEnergyStore((s) => s.addChatMessage);
  const productionData = useEnergyStore((s) => s.productionData);
  const selectedYear = useEnergyStore((s) => s.selectedYear);
  const selectedRegion = useEnergyStore((s) => s.selectedRegion);
  const setSelectedRegion = useEnergyStore((s) => s.setSelectedRegion);
  const dataLastUpdated = useEnergyStore((s) => s.dataLastUpdated);
  const wtiPrice = useEnergyStore((s) => s.wtiPrice);
  const wtiAsOf = useEnergyStore((s) => s.wtiAsOf);
  const kpis = useKPIs(CONTEXT_REGIONS);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function sendMessage(text: string) {
    if (!text.trim() || isLoading) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      role: "user" as const,
      content: text.trim(),
      timestamp: Date.now(),
    };
    addChatMessage(userMsg);
    setInput("");
    setIsLoading(true);

    const triggerPhraseMatch = text.trim().match(/^(show me|filter to|switch to|what about)\s+(.+)$/i);
    if (triggerPhraseMatch) {
      const potentialRegion = triggerPhraseMatch[2].split(/\s/)[0];
      const matchedRegion = CONTEXT_REGIONS.find(
        (r) => potentialRegion.toLowerCase() === r.toLowerCase()
      );
      if (matchedRegion) {
        setSelectedRegion(matchedRegion);
      }
    }

    try {
      const productionSummary = CONTEXT_REGIONS.map((r) => {
        const latest = productionData
          .filter((p) => p.region === r)
          .reduce<{ year: number; value: number } | null>((acc, p) => {
            const y = parseInt(p.date.substring(0, 4), 10);
            if (!acc || y > acc.year) return { year: y, value: p.value };
            if (y === acc.year) return { year: y, value: acc.value + p.value };
            return acc;
          }, null);
        return latest
          ? { region: r, latestYear: latest.year, latestValue: latest.value }
          : { region: r, latestYear: null, latestValue: 0 };
      });

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text.trim(),
          context: {
            selectedYear,
            selectedRegion,
            dataLastUpdated,
            currentWTIPrice: wtiPrice,
            wtiAsOf,
            kpis,
            productionSummary,
          },
        }),
      });
      const data = await res.json();
      let content = data.response ?? "AI provider not configured.";

      // Parse actions
      const actionMatch = content.match(/\[ACTION:FILTER_REGION:(.+?)\]/);
      if (actionMatch) {
        const region = actionMatch[1];
        if (CONTEXT_REGIONS.includes(region)) {
          setSelectedRegion(region);
        }
        content = content.replace(/\[ACTION:FILTER_REGION:(.+?)\]/, "").trim();
      }

      addChatMessage({
        id: `ai-${Date.now()}`,
        role: "assistant",
        content,
        timestamp: Date.now(),
        isDataBacked: data.isDataBacked ?? false,
      });
    } catch {
      addChatMessage({
        id: `ai-${Date.now()}`,
        role: "assistant",
        content: "Connection failed. Check API keys and try again.",
        timestamp: Date.now(),
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex h-[calc(100vh-130px)] flex-col">
      {/* Chat area */}
      <div className="flex-1 overflow-auto">
        {chatMessages.length === 0 ? (
          /* ── Empty state: Research Lab greeting ──────────────── */
          <div className="flex h-full flex-col items-center justify-center px-4">
            {/* Glowing brain icon */}
            <div className="relative mb-6">
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-accent-amber/10 shadow-[0_0_40px_rgba(245,158,11,0.12)]">
                <BrainCircuit size={36} className="text-accent-amber" />
              </div>
              <div className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-accent-green/20">
                <Sparkles size={12} className="text-accent-green" />
              </div>
            </div>

            <h2 className="text-xl font-semibold text-text-primary tracking-tight">
              Research Lab
            </h2>
            <p className="mt-2 max-w-lg text-center text-sm leading-relaxed text-text-muted">
              AI-powered analysis grounded in live EIA production data.
              Ask about regional comparisons, forecasts, and investment opportunities.
            </p>

            {/* Capabilities */}
            <div className="mt-8 flex items-center gap-6 text-[11px] text-text-muted">
              <div className="flex items-center gap-1.5">
                <Database size={12} className="text-accent-amber" />
                Data-grounded
              </div>
              <div className="h-3 w-px bg-border" />
              <div className="flex items-center gap-1.5">
                <Sparkles size={12} className="text-accent-green" />
                Multi-model fallback
              </div>
              <div className="h-3 w-px bg-border" />
              <div className="flex items-center gap-1.5">
                <BrainCircuit size={12} className="text-accent-purple" />
                Investment analysis
              </div>
            </div>

            {/* Suggested prompts */}
            <div className="mt-8 grid w-full max-w-xl grid-cols-1 gap-2 sm:grid-cols-2">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt.text}
                  onClick={() => sendMessage(prompt.text)}
                  className="glass-card-sm glow-border group flex items-center gap-3 px-4 py-3 text-left transition-all"
                >
                  <div className="flex-1">
                    <span className="text-[9px] font-semibold uppercase tracking-widest text-accent-amber">
                      {prompt.category}
                    </span>
                    <p className="mt-0.5 text-xs text-text-secondary group-hover:text-text-primary transition-colors">
                      {prompt.text}
                    </p>
                  </div>
                  <ArrowRight
                    size={14}
                    className="text-text-muted opacity-0 transition-all group-hover:opacity-100 group-hover:text-accent-amber"
                  />
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* ── Chat messages ──────────────────────────────────── */
          <div className="space-y-4 p-4">
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm ${
                    msg.role === "user"
                      ? "bg-accent-amber/15 border border-accent-amber/20 text-text-primary"
                      : "glass-card text-text-primary"
                  }`}
                >
                  {msg.role === "assistant" && (
                    <div className="mb-2 flex items-center gap-2">
                      <BrainCircuit size={12} className="text-accent-amber" />
                      {msg.isDataBacked && (
                        <span className="flex items-center gap-1 text-[10px] font-semibold text-accent-green">
                          <Database size={10} />
                          Data-backed
                        </span>
                      )}
                    </div>
                  )}
                  <p className="whitespace-pre-wrap leading-relaxed">
                    {msg.content}
                  </p>
                  <p className="mt-2 text-[10px] text-text-muted">
                    {new Date(msg.timestamp).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start">
                <div className="glass-card flex items-center gap-3 px-4 py-3 text-sm">
                  <div className="flex gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-accent-amber animate-bounce" />
                    <span className="h-1.5 w-1.5 rounded-full bg-accent-amber animate-bounce [animation-delay:0.1s]" />
                    <span className="h-1.5 w-1.5 rounded-full bg-accent-amber animate-bounce [animation-delay:0.2s]" />
                  </div>
                  <span className="text-xs text-text-muted">
                    Analyzing data...
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Input bar */}
      <div className="border-t border-border bg-bg-surface/50 backdrop-blur-sm p-4">
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage(input);
                }
              }}
              placeholder="Ask about production, forecasts, or investment opportunities..."
              className="w-full rounded-xl border border-border bg-bg-card px-4 py-3 pr-12 text-sm text-text-primary placeholder-text-muted transition-all focus:border-accent-amber/30 focus:shadow-[0_0_12px_rgba(245,158,11,0.06)] focus:outline-none"
            />
          </div>
          <button
            onClick={() => sendMessage(input)}
            disabled={isLoading || !input.trim()}
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-amber/15 text-accent-amber transition-all hover:bg-accent-amber/25 hover:shadow-[0_0_12px_rgba(245,158,11,0.15)] disabled:opacity-30 disabled:hover:bg-accent-amber/15 disabled:hover:shadow-none"
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
