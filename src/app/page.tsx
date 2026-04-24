"use client";

import { useState, useRef, useEffect } from "react";
import { useEnergyStore } from "@/stores/useEnergyStore";
import type { TabId } from "@/types";
import {
  BarChart3,
  Target,
  Globe2,
  BrainCircuit,
  Database,
  Zap,
  ChevronDown,
  Calendar,
  Calculator,
} from "lucide-react";
import ProductionOverview from "@/components/production/ProductionOverview";
import ForecastingEngine from "@/components/forecasting/ForecastingEngine";
import KPIDashboard from "@/components/kpi/KPIDashboard";
import GeographicMap from "@/components/geographic/GeographicMap";
import AIResearchAssistant from "@/components/research/AIResearchAssistant";
import WellEconomics from "@/components/economics/WellEconomics";

const NAV_ITEMS: {
  id: TabId;
  label: string;
  icon: React.ComponentType<{ className?: string; size?: number }>;
}[] = [
  { id: "production", label: "Production", icon: BarChart3 },
  { id: "kpi", label: "KPI Dashboard", icon: Target },
  { id: "geographic", label: "Map View", icon: Globe2 },
  { id: "economics", label: "Well Economics", icon: Calculator },
  { id: "research", label: "AI Research", icon: BrainCircuit },
  { id: "forecasting", label: "Data Explorer", icon: Database },
];

function TabContent() {
  const activeTab = useEnergyStore((s) => s.activeTab);
  switch (activeTab) {
    case "production":
      return <ProductionOverview />;
    case "forecasting":
      return <ForecastingEngine />;
    case "kpi":
      return <KPIDashboard />;
    case "geographic":
      return <GeographicMap />;
    case "research":
      return <AIResearchAssistant />;
    case "economics":
      return <WellEconomics />;
  }
}

function ForecastButton() {
  const selectedYear = useEnergyStore((s) => s.selectedYear);
  const setSelectedYear = useEnergyStore((s) => s.setSelectedYear);
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div ref={ref} className="relative">
      {/* Split button */}
      <div className="flex items-center">
        <button
          className="flex items-center gap-2 rounded-l-lg border border-accent-amber/40 bg-accent-amber/10 px-4 py-2 text-sm font-semibold text-accent-amber transition-all hover:bg-accent-amber/20"
        >
          <Calendar size={14} />
          <span className="font-mono">{selectedYear}</span>
        </button>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`flex items-center rounded-r-lg border border-l-0 border-accent-amber/40 bg-accent-amber/10 px-2 py-2 text-accent-amber transition-all hover:bg-accent-amber/20 ${
            isOpen ? "bg-accent-amber/25" : ""
          }`}
        >
          <ChevronDown
            size={14}
            className={`transition-transform ${isOpen ? "rotate-180" : ""}`}
          />
        </button>
      </div>

      {/* Dropdown slider panel */}
      {isOpen && (
        <div className="absolute right-0 top-full z-50 mt-2 w-80 glass-card p-5 shadow-2xl">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-widest text-text-muted">
              Forecast Year
            </span>
            <span className="rounded-md bg-accent-amber/15 px-2.5 py-1 font-mono text-sm font-bold text-accent-amber">
              {selectedYear}
            </span>
          </div>
          <input
            type="range"
            min={2010}
            max={2035}
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="w-full"
          />
          <div className="mt-2 flex justify-between font-mono text-[10px] text-text-muted">
            <span>2010</span>
            <span>2020</span>
            <span>2035</span>
          </div>
          <div className="mt-3 flex gap-1.5">
            {[2020, 2024, 2026, 2028, 2030, 2035].map((y) => (
              <button
                key={y}
                onClick={() => setSelectedYear(y)}
                className={`flex-1 rounded-md py-1 text-[10px] font-semibold transition-all ${
                  selectedYear === y
                    ? "bg-accent-amber/20 text-accent-amber"
                    : "bg-bg-elevated text-text-muted hover:text-text-secondary"
                }`}
              >
                {y}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Home() {
  const activeTab = useEnergyStore((s) => s.activeTab);
  const setActiveTab = useEnergyStore((s) => s.setActiveTab);

  return (
    <div className="flex h-full bg-bg-deep">
      {/* ── Vertical Sidebar ───────────────────────────────────── */}
      <aside className="flex w-[68px] flex-col items-center border-r border-border bg-bg-surface py-4">
        {/* Logo */}
        <div className="mb-8 flex h-10 w-10 items-center justify-center rounded-xl bg-accent-amber/10 shadow-[0_0_18px_rgba(245,158,11,0.18)]">
          <Zap size={20} className="text-accent-amber" />
        </div>

        {/* Nav items */}
        <nav className="flex flex-1 flex-col items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                title={item.label}
                className={`group relative flex h-11 w-11 items-center justify-center rounded-xl transition-all duration-200 ${
                  isActive
                    ? "bg-accent-amber/15 text-accent-amber shadow-[0_0_14px_rgba(245,158,11,0.18)]"
                    : "text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
                }`}
              >
                <Icon size={20} />
                {/* Active indicator */}
                {isActive && (
                  <div className="absolute -left-[17px] top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-accent-amber" />
                )}
                {/* Tooltip */}
                <div className="pointer-events-none absolute left-full ml-3 whitespace-nowrap rounded-lg border border-border bg-bg-card px-3 py-1.5 text-xs font-medium text-text-primary opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                  {item.label}
                </div>
              </button>
            );
          })}
        </nav>

        {/* Bottom indicator */}
        <div className="mt-auto flex flex-col items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-accent-green animate-subtle-glow" />
          <span className="text-[9px] text-text-muted">Live</span>
        </div>
      </aside>

      {/* ── Main Area ──────────────────────────────────────────── */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Header */}
        <header className="flex h-14 items-center justify-between border-b border-border bg-bg-surface/80 backdrop-blur-sm px-6">
          <div>
            <h1 className="text-sm font-semibold text-text-primary tracking-tight">
              {NAV_ITEMS.find((n) => n.id === activeTab)?.label ?? "Dashboard"}
            </h1>
            <p className="text-[11px] text-text-muted">
              Energy Intelligence System
            </p>
          </div>

          <div className="flex items-center gap-4">
            {/* Status pill */}
            <div className="flex items-center gap-2 rounded-full border border-border bg-bg-card px-3 py-1.5">
              <div className="h-1.5 w-1.5 rounded-full bg-accent-green animate-subtle-glow" />
              <span className="text-[11px] text-text-muted">EIA Connected</span>
            </div>

            {/* Forecast split button */}
            <ForecastButton />
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-auto p-6">
          <TabContent />
        </main>
      </div>
    </div>
  );
}
