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
import { TrendingUp, TrendingDown, Crown, Activity } from "lucide-react";
import { useEIAData } from "@/hooks/useEIAData";
import { useEnergyStore } from "@/stores/useEnergyStore";
import { REGION_COLORS } from "@/lib/geo/regions";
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
  const { isLoadingData, dataError } = useEIAData();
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
      {/* Summary Cards */}
      {summaryStats && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="glass-card glow-border p-5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-text-muted">
                Total Production
              </p>
              <Activity size={14} className="text-accent-blue" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-text-primary">
              {(summaryStats.total / 1000).toFixed(0)}
              <span className="ml-1 text-sm font-normal text-text-muted">K bbl</span>
            </p>
            <p className="mt-1 text-[11px] text-text-muted">
              Year {summaryStats.latestYear}
            </p>
          </div>

          <div className="glass-card glow-border p-5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-text-muted">
                Top Producer
              </p>
              <Crown size={14} className="text-accent-amber" />
            </div>
            <p className="mt-2 text-2xl font-bold text-text-primary">
              {summaryStats.topRegion}
            </p>
            <p className="mt-1 font-mono text-[11px] text-accent-blue">
              {(summaryStats.topVal / 1000).toFixed(0)}K bbl
            </p>
          </div>

          <div className="glass-card glow-border p-5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-text-muted">
                YoY Change
              </p>
              {typeof summaryStats.yoyChange === "string" &&
              summaryStats.yoyChange.startsWith("-") ? (
                <TrendingDown size={14} className="text-accent-red" />
              ) : (
                <TrendingUp size={14} className="text-accent-green" />
              )}
            </div>
            <p
              className={`mt-2 font-mono text-2xl font-bold ${
                typeof summaryStats.yoyChange === "string" &&
                summaryStats.yoyChange.startsWith("-")
                  ? "text-accent-red"
                  : "text-accent-green"
              }`}
            >
              {summaryStats.yoyChange}%
            </p>
            <p className="mt-1 text-[11px] text-text-muted">year-over-year</p>
          </div>
        </div>
      )}

      {/* Region filter + provenance */}
      <div className="flex items-center justify-between">
        <div className="flex flex-wrap gap-2">
          {TOP_REGIONS.map((region) => (
            <button
              key={region}
              onClick={() => toggleRegion(region)}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition-all ${
                activeRegions.includes(region)
                  ? "border-accent-blue/30 bg-accent-blue/10 text-accent-blue"
                  : "border-border bg-bg-card text-text-muted hover:border-border-glow hover:text-text-secondary"
              }`}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: REGION_COLORS[region] ?? "#666" }}
              />
              {region}
            </button>
          ))}
        </div>

        {dataLastUpdated && (
          <div className="flex items-center gap-2 text-[10px] text-text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-accent-green animate-subtle-glow" />
            EIA Open Data &middot;{" "}
            {new Date(dataLastUpdated).toLocaleDateString()}
          </div>
        )}
      </div>

      {/* Area Chart */}
      <div className="glass-card p-5">
        <h2 className="mb-5 text-xs font-semibold uppercase tracking-widest text-text-muted">
          Annual Crude Oil Production by State
        </h2>
        <ResponsiveContainer width="100%" height={420}>
          <AreaChart data={chartData}>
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
                  <stop
                    offset="0%"
                    stopColor={REGION_COLORS[region] ?? "#666"}
                    stopOpacity={0.35}
                  />
                  <stop
                    offset="100%"
                    stopColor={REGION_COLORS[region] ?? "#666"}
                    stopOpacity={0.02}
                  />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
            <XAxis
              dataKey="year"
              tick={{ fill: "#4a5568", fontSize: 11 }}
              stroke="rgba(255,255,255,0.04)"
              tickLine={false}
            />
            <YAxis
              tick={{ fill: "#4a5568", fontSize: 11 }}
              stroke="rgba(255,255,255,0.04)"
              tickLine={false}
              tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}K`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#151921",
                border: "1px solid rgba(255,255,255,0.06)",
                borderRadius: 10,
                color: "#e8ecf4",
                fontSize: 12,
                boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
              }}
              formatter={(value) => [
                `${(Number(value) / 1000).toFixed(1)}K bbl`,
              ]}
            />
            <Legend
              wrapperStyle={{ fontSize: 11, color: "#8892a4" }}
            />
            {activeRegions.map((region) => (
              <Area
                key={region}
                type="monotone"
                dataKey={region}
                stackId="1"
                stroke={REGION_COLORS[region] ?? "#666"}
                fill={`url(#grad-${region.replace(/\s/g, "")})`}
                strokeWidth={1.5}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
