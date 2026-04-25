"use client";

import { useMemo, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { TrendingUp, TrendingDown, Crown, Activity, RefreshCw, AlertCircle } from "lucide-react";
import { useEIAData } from "@/hooks/useEIAData";
import { useEnergyStore } from "@/stores/useEnergyStore";
import { stateColor, formatKMB } from "@/lib/charts/theme";
import {
  AXIS_PROPS,
  GRID_PROPS,
  TOOLTIP_CONTENT_STYLE,
  TOOLTIP_LABEL_STYLE,
  TOOLTIP_ITEM_STYLE,
  LEGEND_PROPS,
} from "@/lib/charts/theme";
import { DataLoading, DataError } from "@/components/shared/LoadingSpinner";

const TOP_REGIONS = [
  "Texas",
  "New Mexico",
  "North Dakota",
  "Alaska",
  "Colorado",
  "Oklahoma",
];

export default function ProductionOverview() {
  const { isLoadingData, dataError, refresh, isStaleFallback } = useEIAData();
  const productionData = useEnergyStore((s) => s.productionData);
  const dataLastUpdated = useEnergyStore((s) => s.dataLastUpdated);
  const [activeRegions, setActiveRegions] = useState<string[]>(TOP_REGIONS);

  const chartData = useMemo(() => {
    if (productionData.length === 0) return [];
    const yearMap = new Map<number, Record<string, number>>();
    for (const d of productionData) {
      const year = parseInt(d.date.substring(0, 4), 10);
      if (isNaN(year) || !activeRegions.includes(d.region)) continue;
      if (!yearMap.has(year)) yearMap.set(year, { year } as Record<string, number>);
      const row = yearMap.get(year)!;
      row[d.region] = (row[d.region] ?? 0) + d.value;
    }
    return Array.from(yearMap.values()).sort(
      (a, b) => (a.year as number) - (b.year as number)
    );
  }, [productionData, activeRegions]);

  const summaryStats = useMemo(() => {
    if (chartData.length === 0) return null;
    const latest = chartData[chartData.length - 1];
    const prev = chartData.length > 1 ? chartData[chartData.length - 2] : null;

    let totalLatest = 0;
    let topRegion = "";
    let topVal = 0;
    for (const region of activeRegions) {
      const val = (latest[region] as number) ?? 0;
      totalLatest += val;
      if (val > topVal) { topVal = val; topRegion = region; }
    }

    let totalPrev = 0;
    if (prev) {
      for (const region of activeRegions) totalPrev += (prev[region] as number) ?? 0;
    }
    const yoyChange = totalPrev > 0
      ? (((totalLatest - totalPrev) / totalPrev) * 100).toFixed(1)
      : "N/A";

    return { total: totalLatest, topRegion, topVal, yoyChange, latestYear: latest.year };
  }, [chartData, activeRegions]);

  const toggleRegion = (region: string) => {
    setActiveRegions((prev) =>
      prev.includes(region) ? prev.filter((r) => r !== region) : [...prev, region]
    );
  };

  if (dataError) return <DataError error={dataError} />;
  if (isLoadingData) return <DataLoading message="Fetching EIA production data..." />;

  return (
    <div className="space-y-6">
      {isStaleFallback && (
        <div className="flex items-center gap-3 rounded-lg border border-accent-amber/30 bg-accent-amber/5 px-4 py-2.5">
          <AlertCircle size={14} className="text-accent-amber" />
          <span className="text-sm text-text-secondary">
            Live EIA API unreachable — showing cached snapshot from{" "}
            <span className="font-mono font-semibold text-accent-amber">
              {dataLastUpdated
                ? new Date(dataLastUpdated).toLocaleDateString()
                : "2024-12-31"}
            </span>
            . All charts and KPIs remain functional.
          </span>
          <button
            onClick={refresh}
            disabled={isLoadingData}
            className="ml-auto flex items-center gap-1.5 rounded-md bg-accent-amber/15 px-3 py-1 text-[11px] font-semibold text-accent-amber hover:bg-accent-amber/25 disabled:opacity-40"
          >
            <RefreshCw size={11} className={isLoadingData ? "animate-spin" : ""} />
            Retry live
          </button>
        </div>
      )}
      {/* Summary Cards */}
      {summaryStats && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <KpiCard
            icon={<Activity size={14} />}
            label="Total Production"
            value={`${formatKMB(summaryStats.total, 1)}`}
            unit="bbl"
            subtitle={`Year ${summaryStats.latestYear}`}
            tone="amber"
          />
          <KpiCard
            icon={<Crown size={14} />}
            label="Top Producer"
            value={summaryStats.topRegion}
            unit={`${formatKMB(summaryStats.topVal)} bbl`}
            subtitle="Leading state"
            tone="amber"
            valueIsText
          />
          <KpiCard
            icon={
              typeof summaryStats.yoyChange === "string" &&
              summaryStats.yoyChange.startsWith("-") ? (
                <TrendingDown size={14} />
              ) : (
                <TrendingUp size={14} />
              )
            }
            label="YoY Change"
            value={`${summaryStats.yoyChange}%`}
            unit="year-over-year"
            subtitle="vs. prior period"
            tone={
              typeof summaryStats.yoyChange === "string" &&
              summaryStats.yoyChange.startsWith("-")
                ? "red"
                : "green"
            }
          />
        </div>
      )}

      {/* Region filter + provenance */}
      <div className="flex items-center justify-between">
        <div className="flex flex-wrap gap-2">
          {TOP_REGIONS.map((region) => {
            const color = stateColor(region);
            const active = activeRegions.includes(region);
            return (
              <button
                key={region}
                onClick={() => toggleRegion(region)}
                style={active ? { borderColor: color, color } : undefined}
                className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-all ${
                  active
                    ? "bg-bg-card"
                    : "border-border bg-bg-card text-text-secondary hover:text-text-primary"
                }`}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: color }}
                />
                {region}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          {dataLastUpdated && (
            <div className="flex items-center gap-2 text-[10px] text-text-secondary">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isStaleFallback
                    ? "bg-accent-amber"
                    : "bg-accent-green animate-subtle-glow"
                }`}
              />
              {isStaleFallback ? "Cached" : "EIA Open Data"} &middot;{" "}
              {new Date(dataLastUpdated).toLocaleDateString()}
            </div>
          )}
          <button
            onClick={refresh}
            disabled={isLoadingData}
            title="Re-fetch live EIA data"
            className="flex items-center gap-1.5 rounded-md border border-border bg-bg-card px-2.5 py-1 text-[11px] font-semibold text-text-secondary transition-colors hover:border-accent-amber/40 hover:text-accent-amber disabled:opacity-40"
          >
            <RefreshCw size={11} className={isLoadingData ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {/* Area Chart */}
      <div className="glass-card p-5">
        <h2 className="chart-title mb-5">
          Annual Crude Oil Production by State
        </h2>
        <ResponsiveContainer width="100%" height={440}>
          <AreaChart data={chartData} margin={{ top: 10, right: 20, bottom: 12, left: 0 }}>
            <defs>
              {activeRegions.map((region) => (
                <linearGradient
                  key={region}
                  id={`grad-${region.replace(/\s/g, "")}`}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor={stateColor(region)} stopOpacity={0.2} />
                  <stop offset="100%" stopColor={stateColor(region)} stopOpacity={0.01} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid {...GRID_PROPS} />
            <XAxis dataKey="year" {...AXIS_PROPS} />
            <YAxis
              {...AXIS_PROPS}
              tickFormatter={(v: number) => formatKMB(v, 0)}
              width={60}
            />
            <Tooltip
              contentStyle={TOOLTIP_CONTENT_STYLE}
              labelStyle={TOOLTIP_LABEL_STYLE}
              itemStyle={TOOLTIP_ITEM_STYLE}
              formatter={(value, name) => [
                `${formatKMB(Number(value), 1)} bbl`,
                String(name),
              ]}
            />
            <Legend {...LEGEND_PROPS} />
            {activeRegions.map((region) => (
              <Area
                key={region}
                type="monotone"
                dataKey={region}
                stackId="1"
                stroke={stateColor(region)}
                fill={`url(#grad-${region.replace(/\s/g, "")})`}
                strokeWidth={2}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function KpiCard({
  icon,
  label,
  value,
  unit,
  subtitle,
  tone,
  valueIsText,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  unit: string;
  subtitle: string;
  tone: "amber" | "green" | "red";
  valueIsText?: boolean;
}) {
  const toneColor = {
    amber: "text-accent-amber",
    green: "text-accent-green",
    red: "text-accent-red",
  }[tone];
  const border =
    tone === "amber"
      ? "border-l-accent-amber"
      : tone === "green"
      ? "border-l-accent-green"
      : "border-l-accent-red";
  return (
    <div
      className={`rounded-lg border border-white/5 bg-bg-card p-5 border-l-[3px] ${border}`}
    >
      <div className="flex items-center justify-between">
        <p className="label-caps">{label}</p>
        <div className={`${toneColor}`}>{icon}</div>
      </div>
      <p
        className={`mt-2 font-mono text-2xl font-bold ${
          valueIsText ? "text-text-primary" : toneColor
        }`}
      >
        {value}
        {!valueIsText && (
          <span className="ml-1 text-sm font-normal text-text-secondary">
            {unit}
          </span>
        )}
      </p>
      <p className="mt-1 text-[11px] text-text-secondary">
        {valueIsText ? unit : subtitle}
      </p>
    </div>
  );
}
