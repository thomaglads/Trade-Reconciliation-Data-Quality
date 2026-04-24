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
  DollarSign,
  TrendingDown,
} from "lucide-react";
import { useEIAData } from "@/hooks/useEIAData";
import { useKPIs } from "@/hooks/useKPIs";
import { useEnergyStore } from "@/stores/useEnergyStore";
import { REGION_COLORS } from "@/lib/geo/regions";
import { DataLoading, DataError } from "@/components/shared/LoadingSpinner";

const KPI_REGIONS = [
  "Texas",
  "New Mexico",
  "North Dakota",
  "Alaska",
  "Colorado",
  "Oklahoma",
];

function formatNum(n: number, decimals = 1): string {
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(decimals)}M`;
  if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(decimals)}K`;
  return n.toFixed(decimals);
}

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
    return { totalProd, avgGrowth, totalRev, avgDecline };
  }, [kpis]);

  if (dataError) return <DataError error={dataError} />;
  if (isLoadingData) return <DataLoading message="Computing KPIs..." />;

  return (
    <div className="space-y-6">
      {selectedRegion && (
        <div className="flex items-center gap-3 rounded-lg border border-accent-blue/30 bg-accent-blue/5 px-4 py-2.5">
          <span className="text-sm text-text-secondary">
            Filtered to{" "}
            <span className="font-semibold text-accent-blue">{selectedRegion}</span>
            <span className="ml-2 text-[11px] text-text-muted">
              (set from Map View)
            </span>
          </span>
          <button
            onClick={() => setSelectedRegion(null)}
            className="ml-auto rounded-md border border-border px-2.5 py-1 text-[11px] text-text-muted hover:text-text-primary"
          >
            Clear filter
          </button>
        </div>
      )}
      {/* KPI Cards */}
      {totals && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <GlassKPICard
            icon={<Activity size={16} />}
            label="Projected Production"
            value={formatNum(totals.totalProd)}
            unit="bbl"
            subtitle={`${activeRegions.length} region${activeRegions.length === 1 ? "" : "s"} tracked`}
            accent="blue"
          />
          <GlassKPICard
            icon={<TrendingUp size={16} />}
            label="Avg Growth Rate"
            value={`${totals.avgGrowth >= 0 ? "+" : ""}${totals.avgGrowth.toFixed(2)}%`}
            unit="YoY"
            subtitle="Mean across regions"
            accent={totals.avgGrowth >= 0 ? "green" : "red"}
          />
          <GlassKPICard
            icon={<DollarSign size={16} />}
            label="Revenue Potential"
            value={`$${formatNum(totals.totalRev)}`}
            unit="@ $75 WTI"
            subtitle="Production x WTI"
            accent="amber"
          />
          <GlassKPICard
            icon={<TrendingDown size={16} />}
            label="Avg Decline Rate"
            value={`${totals.avgDecline.toFixed(2)}%`}
            unit="3yr trailing"
            subtitle="Declining basins"
            accent={totals.avgDecline < -5 ? "red" : "blue"}
          />
        </div>
      )}

      {/* Bar Chart */}
      <div className="glass-card p-5">
        <h3 className="mb-5 text-xs font-semibold uppercase tracking-widest text-text-muted">
          Projected Production by Region ({selectedYear})
        </h3>
        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={kpis} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
            <XAxis
              type="number"
              tick={{ fill: "#4a5568", fontSize: 11 }}
              stroke="rgba(255,255,255,0.04)"
              tickLine={false}
              tickFormatter={(v: number) => `${formatNum(v)}`}
            />
            <YAxis
              type="category"
              dataKey="region"
              tick={{ fill: "#8892a4", fontSize: 11 }}
              stroke="rgba(255,255,255,0.04)"
              tickLine={false}
              width={100}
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
              formatter={(value) => [`${formatNum(Number(value))} bbl`]}
            />
            <Bar dataKey="projectedProduction" radius={[0, 6, 6, 0]}>
              {kpis.map((k) => (
                <Cell
                  key={k.region}
                  fill={REGION_COLORS[k.region] ?? "#00D1FF"}
                  fillOpacity={0.7}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Comparison Table */}
      <div className="glass-card p-5">
        <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest text-text-muted">
          Regional KPI Comparison
        </h3>
        <div className="overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-[11px] uppercase tracking-wider text-text-muted">
              <tr>
                <th className="py-3 pr-4">Region</th>
                <th className="py-3 pr-4 text-right">Production</th>
                <th className="py-3 pr-4 text-right">Growth</th>
                <th className="py-3 pr-4 text-right">Revenue</th>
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
                          style={{
                            backgroundColor: REGION_COLORS[k.region] ?? "#666",
                          }}
                        />
                        {k.region}
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-right font-mono text-text-primary">
                      {formatNum(k.projectedProduction)}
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
                      ${formatNum(k.revenuePotential)}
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

function GlassKPICard({
  icon,
  label,
  value,
  unit,
  subtitle,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  unit: string;
  subtitle: string;
  accent: "green" | "red" | "blue" | "amber";
}) {
  const glowMap = {
    green: "shadow-[0_0_20px_rgba(0,229,155,0.08)] border-accent-green/15",
    red: "shadow-[0_0_20px_rgba(255,77,106,0.08)] border-accent-red/15",
    blue: "shadow-[0_0_20px_rgba(0,209,255,0.08)] border-accent-blue/15",
    amber: "shadow-[0_0_20px_rgba(255,178,36,0.08)] border-accent-amber/15",
  };
  const textMap = {
    green: "text-accent-green",
    red: "text-accent-red",
    blue: "text-accent-blue",
    amber: "text-accent-amber",
  };
  const iconBgMap = {
    green: "bg-accent-green/10",
    red: "bg-accent-red/10",
    blue: "bg-accent-blue/10",
    amber: "bg-accent-amber/10",
  };

  return (
    <div className={`glass-card border p-5 ${glowMap[accent]}`}>
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">
          {label}
        </p>
        <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${iconBgMap[accent]} ${textMap[accent]}`}>
          {icon}
        </div>
      </div>
      <p className={`mt-2 font-mono text-2xl font-bold ${textMap[accent]}`}>
        {value}
      </p>
      <p className="mt-1 text-[10px] text-text-muted">
        {unit} &middot; {subtitle}
      </p>
    </div>
  );
}
