"use client";

import { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import {
  Activity,
  TrendingUp,
  TrendingDown,
  Gauge,
  Trophy,
} from "lucide-react";
import { useEIAData } from "@/hooks/useEIAData";
import { useKPIs } from "@/hooks/useKPIs";
import { useEnergyStore } from "@/stores/useEnergyStore";
import {
  AXIS_PROPS,
  GRID_PROPS,
  TOOLTIP_CONTENT_STYLE,
  TOOLTIP_LABEL_STYLE,
  TOOLTIP_ITEM_STYLE,
  formatKMB,
  formatMoneyKMB,
  stateColor,
} from "@/lib/charts/theme";
import { DataLoading, DataError } from "@/components/shared/LoadingSpinner";
import DataVerification from "./DataVerification";

const KPI_REGIONS = [
  "Texas",
  "New Mexico",
  "North Dakota",
  "Alaska",
  "Colorado",
  "Oklahoma",
  "California",
  "Wyoming",
  "Louisiana",
  "Pennsylvania",
  "Utah",
  "Montana",
  "West Virginia",
  "Kansas",
  "Mississippi",
];

export default function KPIDashboard() {
  const { isLoadingData, dataError } = useEIAData();
  const selectedYear = useEnergyStore((s) => s.selectedYear);
  const selectedRegion = useEnergyStore((s) => s.selectedRegion);
  const setSelectedRegion = useEnergyStore((s) => s.setSelectedRegion);
  const activeRegions = selectedRegion ? [selectedRegion] : KPI_REGIONS;
  const kpis = useKPIs(activeRegions);

  const totals = useMemo(() => {
    if (kpis.length === 0) return null;
    const totalProd = kpis.reduce((s, k) => s + k.projectedProduction, 0);
    const avgGrowth = kpis.reduce((s, k) => s + k.growthRate, 0) / kpis.length;
    const totalRev = kpis.reduce((s, k) => s + k.revenuePotential, 0);
    const declining = kpis.filter((k) => k.declineRate < 0);
    const avgDecline =
      declining.reduce((s, k) => s + k.declineRate, 0) / (declining.length || 1);
    const avgConsistency =
      kpis.reduce((s, k) => s + k.consistencyScore, 0) / kpis.length;

    // Relative Performance: best-ranked region in the active cohort.
    const ranked = [...kpis].sort(
      (a, b) => (a.relativeRank ?? 999) - (b.relativeRank ?? 999)
    );
    const top = ranked[0];
    return {
      totalProd,
      avgGrowth,
      totalRev,
      avgDecline,
      avgConsistency,
      topRegion: top?.region ?? null,
      topRank: top?.relativeRank ?? null,
      topRankOf: top?.relativeOf ?? null,
      topPercentile: top?.relativePercentile ?? null,
    };
  }, [kpis]);

  if (dataError) return <DataError error={dataError} />;
  if (isLoadingData) return <DataLoading message="Computing KPIs..." />;

  return (
    <div className="space-y-6">
      {selectedRegion && (
        <div className="flex items-center gap-3 rounded-lg border border-accent-amber/30 bg-accent-amber/5 px-4 py-2.5">
          <span className="text-sm text-text-secondary">
            Filtered to{" "}
            <span className="font-semibold text-accent-amber">{selectedRegion}</span>
            <span className="ml-2 text-[11px] text-text-secondary">
              (set from Map View)
            </span>
          </span>
          <button
            onClick={() => setSelectedRegion(null)}
            className="ml-auto rounded-md border border-border px-2.5 py-1 text-[11px] text-text-secondary hover:text-text-primary"
          >
            Clear filter
          </button>
        </div>
      )}

      {/* KPI Cards */}
      {totals && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <KPICard
            icon={<Activity size={14} />}
            label="Projected Production"
            value={formatKMB(totals.totalProd)}
            unit="bbl"
            subtitle={`${activeRegions.length} region${activeRegions.length === 1 ? "" : "s"} tracked`}
            tone="amber"
          />
          <KPICard
            icon={<TrendingUp size={14} />}
            label="Avg Growth Rate"
            value={`${totals.avgGrowth >= 0 ? "+" : ""}${totals.avgGrowth.toFixed(2)}%`}
            unit="YoY"
            subtitle="Mean across regions"
            tone={totals.avgGrowth >= 0 ? "green" : "red"}
          />
          <KPICard
            icon={<Gauge size={14} />}
            label="Consistency Score"
            value={`${Math.round(totals.avgConsistency)}/100`}
            unit="Stability"
            subtitle="Higher is more reliable"
            tone={totals.avgConsistency > 70 ? "green" : totals.avgConsistency > 40 ? "amber" : "red"}
          />
          <KPICard
            icon={<TrendingDown size={14} />}
            label="Avg Decline Rate"
            value={`${totals.avgDecline.toFixed(2)}%`}
            unit="3yr trailing"
            subtitle="Declining basins"
            tone={totals.avgDecline < -5 ? "red" : "amber"}
          />
          <KPICard
            icon={<Trophy size={14} />}
            label="Relative Performance"
            value={
              totals.topRank != null && totals.topRankOf != null
                ? `#${totals.topRank} of ${totals.topRankOf}`
                : "—"
            }
            unit={
              totals.topPercentile != null
                ? `top ${totals.topPercentile}%`
                : "rank"
            }
            subtitle={`Leader: ${totals.topRegion ?? "—"}`}
            tone={
              totals.topPercentile != null && totals.topPercentile <= 20
                ? "green"
                : totals.topPercentile != null && totals.topPercentile <= 50
                ? "amber"
                : "red"
            }
          />
        </div>
      )}

      {/* Bar Chart */}
      <div className="glass-card p-5">
        <h3 className="chart-title mb-5">
          Projected Production by Region ({selectedYear})
        </h3>
        <ResponsiveContainer width="100%" height={340}>
          <BarChart
            data={kpis}
            layout="vertical"
            margin={{ top: 6, right: 20, bottom: 6, left: 10 }}
          >
            <CartesianGrid {...GRID_PROPS} />
            <XAxis
              type="number"
              {...AXIS_PROPS}
              tickFormatter={(v: number) => formatKMB(v, 0)}
            />
            <YAxis
              type="category"
              dataKey="region"
              {...AXIS_PROPS}
              width={110}
            />
            <Tooltip
              contentStyle={TOOLTIP_CONTENT_STYLE}
              labelStyle={TOOLTIP_LABEL_STYLE}
              itemStyle={TOOLTIP_ITEM_STYLE}
              formatter={(value) => [`${formatKMB(Number(value))} bbl`, "Production"]}
            />
            <Bar dataKey="projectedProduction" radius={[0, 6, 6, 0]}>
              {kpis.map((k) => (
                <Cell key={k.region} fill={stateColor(k.region)} fillOpacity={0.9} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Data Verification Panel */}
      <DataVerification regions={activeRegions} />

      {/* Comparison Table */}
      <div className="glass-card p-5">
        <h3 className="chart-title mb-4">Regional KPI Comparison</h3>
        <div className="overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-[11px] uppercase tracking-wider text-text-secondary">
              <tr>
                <th className="py-3 pr-4">Region</th>
                <th className="py-3 pr-4 text-right">Production</th>
                <th className="py-3 pr-4 text-right">Growth</th>
                <th className="py-3 pr-4 text-right">Revenue</th>
                <th className="py-3 pr-4 text-right">Consistency</th>
                <th className="py-3 text-right">Decline</th>
              </tr>
            </thead>
            <tbody>
              {[...kpis]
                .sort((a, b) => b.projectedProduction - a.projectedProduction)
                .map((k) => (
                  <tr key={k.region} className="border-t border-border">
                    <td className="py-3 pr-4 font-medium text-text-primary">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: stateColor(k.region) }}
                        />
                        {k.region}
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-right font-mono text-text-primary">
                      {formatKMB(k.projectedProduction)}
                    </td>
                    <td
                      className={`py-3 pr-4 text-right font-mono ${
                        k.growthRate >= 0 ? "text-accent-green" : "text-accent-red"
                      }`}
                    >
                      {k.growthRate >= 0 ? "+" : ""}
                      {k.growthRate.toFixed(2)}%
                    </td>
                    <td className="py-3 pr-4 text-right font-mono text-accent-amber">
                      {formatMoneyKMB(k.revenuePotential)}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono">
                      <span
                        className={
                          k.consistencyScore > 70
                            ? "text-accent-green"
                            : k.consistencyScore > 40
                            ? "text-accent-amber"
                            : "text-accent-red"
                        }
                      >
                        {k.consistencyScore}
                      </span>
                    </td>
                    <td
                      className={`py-3 text-right font-mono ${
                        k.declineRate < 0 ? "text-accent-red" : "text-accent-green"
                      }`}
                    >
                      {k.declineRate.toFixed(2)}%
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function KPICard({
  icon,
  label,
  value,
  unit,
  subtitle,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  unit: string;
  subtitle: string;
  tone: "amber" | "green" | "red";
}) {
  const toneColor = {
    amber: "text-accent-amber",
    green: "text-accent-green",
    red: "text-accent-red",
  }[tone];
  const borderColor = {
    amber: "border-l-accent-amber",
    green: "border-l-accent-green",
    red: "border-l-accent-red",
  }[tone];
  return (
    <div
      className={`rounded-lg border border-white/5 bg-bg-card p-5 border-l-[3px] ${borderColor}`}
    >
      <div className="flex items-center justify-between">
        <p className="label-caps">{label}</p>
        <div className={toneColor}>{icon}</div>
      </div>
      <p className={`mt-2 font-mono text-2xl font-bold ${toneColor}`}>
        {value}
      </p>
      <p className="mt-1 text-[11px] text-text-secondary">
        {unit} · {subtitle}
      </p>
    </div>
  );
}
