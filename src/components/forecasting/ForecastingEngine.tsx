"use client";

import { useState, useMemo, useEffect } from "react";
import {
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  ComposedChart,
  Legend,
  ReferenceLine,
} from "recharts";
import { AlertTriangle, TrendingUp, TrendingDown, X } from "lucide-react";
import { useEIAData } from "@/hooks/useEIAData";
import { useForecast } from "@/hooks/useForecast";
import { useEnergyStore } from "@/stores/useEnergyStore";
import { getUniqueRegions } from "@/lib/forecasting/preprocessor";
import {
  AXIS_PROPS,
  GRID_PROPS,
  TOOLTIP_CONTENT_STYLE,
  TOOLTIP_LABEL_STYLE,
  TOOLTIP_ITEM_STYLE,
  LEGEND_PROPS,
  CHART_COLORS,
  formatKMB,
} from "@/lib/charts/theme";
import { DataLoading, DataError } from "@/components/shared/LoadingSpinner";

export default function ForecastingEngine() {
  const { isLoadingData, dataError } = useEIAData();
  const productionData = useEnergyStore((s) => s.productionData);
  const selectedYear = useEnergyStore((s) => s.selectedYear);
  const selectedRegion = useEnergyStore((s) => s.selectedRegion);
  const setSelectedRegion = useEnergyStore((s) => s.setSelectedRegion);
  const [forecastRegion, setForecastRegion] = useState("Texas");

  const handleClearRegion = () => {
    setSelectedRegion(null);
    setForecastRegion("U.S.");
  };

  const regions = useMemo(
    () => getUniqueRegions(productionData),
    [productionData]
  );

  useEffect(() => {
    if (selectedRegion) setForecastRegion(selectedRegion);
  }, [selectedRegion]);

  const { points, regression } = useForecast(forecastRegion);

  if (dataError) return <DataError error={dataError} />;
  if (isLoadingData) return <DataLoading message="Initializing forecasting engine..." />;

  const r2Display = regression.rSquared.toFixed(3);
  const weakFit = regression.rSquared < 0.3;

  return (
    <div className="space-y-6">
      {/* Controls bar */}
      <div className="flex flex-wrap items-center gap-4">
        <div>
          <label className="label-caps mb-1.5 block">Region</label>
          <div className="flex items-center gap-2">
            <select
              value={forecastRegion}
              onChange={(e) => setForecastRegion(e.target.value)}
              className="rounded-md border border-white/5 bg-bg-card px-3 py-2 text-sm text-text-primary focus:border-accent-amber/50 focus:outline-none"
            >
              {regions.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            {(selectedRegion || forecastRegion !== "U.S.") && (
              <button
                onClick={handleClearRegion}
                title="Clear region filter and show all-U.S. data"
                className="flex items-center gap-1.5 rounded-md border border-white/5 bg-bg-card px-3 py-2 text-[11px] font-semibold text-text-secondary transition-colors hover:border-accent-amber/40 hover:text-accent-amber"
              >
                <X size={12} />
                Clear Region
              </button>
            )}
          </div>
        </div>

        {/* Methodology badges */}
        <div className="flex items-center gap-2 pt-6">
          <span className="rounded-md border border-white/5 bg-bg-card px-3 py-1.5 text-[11px] font-semibold text-accent-amber">
            Linear Regression
          </span>
          <span
            className={`rounded-md border border-white/5 bg-bg-card px-3 py-1.5 font-mono text-[11px] font-semibold ${
              weakFit ? "text-accent-red" : "text-accent-green"
            }`}
          >
            R² = {r2Display}
          </span>
          <span
            className={`flex items-center gap-1.5 rounded-md border border-white/5 bg-bg-card px-3 py-1.5 text-[11px] font-semibold ${
              regression.slope >= 0 ? "text-accent-green" : "text-accent-red"
            }`}
          >
            {regression.slope >= 0 ? (
              <TrendingUp size={12} />
            ) : (
              <TrendingDown size={12} />
            )}
            {regression.slope >= 0 ? "Growing" : "Declining"}
          </span>
        </div>
      </div>

      {/* Weak fit warning */}
      {weakFit && (
        <div className="flex items-center gap-3 rounded-lg border border-accent-amber/30 bg-accent-amber/5 px-4 py-3">
          <AlertTriangle size={16} className="text-accent-amber" />
          <p className="text-sm text-accent-amber">
            Weak trend (R² = {r2Display}). Forecast may be unreliable for{" "}
            {forecastRegion}.
          </p>
        </div>
      )}

      {/* Year context */}
      <div className="flex items-center gap-3 text-xs text-text-secondary">
        <span>Historical up to</span>
        <span className="font-mono font-bold text-accent-amber">
          {selectedYear}
        </span>
        <span className="h-3 w-px bg-border" />
        <span>Forecast through 2035</span>
      </div>

      {/* Chart */}
      <div className="glass-card p-5">
        <h2 className="chart-title mb-5">
          {forecastRegion} — Production Forecast
        </h2>
        <ResponsiveContainer width="100%" height={450}>
          <ComposedChart data={points} margin={{ top: 10, right: 20, bottom: 12, left: 0 }}>
            <defs>
              <linearGradient id="forecastBand" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={CHART_COLORS.amber} stopOpacity={0.1} />
                <stop offset="100%" stopColor={CHART_COLORS.amber} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid {...GRID_PROPS} />
            <XAxis dataKey="year" {...AXIS_PROPS} />
            <YAxis
              {...AXIS_PROPS}
              width={60}
              tickFormatter={(v: number) => formatKMB(v, 0)}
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

            <ReferenceLine
              x={selectedYear}
              stroke={CHART_COLORS.red}
              strokeDasharray="6 4"
              strokeWidth={3}
              ifOverflow="extendDomain"
              label={{
                value: `${selectedYear}`,
                fill: CHART_COLORS.amber,
                fontSize: 13,
                fontWeight: 700,
                position: "insideBottomRight",
                offset: 15,
              }}
            />

            <Area
              type="monotone"
              dataKey="upperBound"
              stroke="none"
              fill="url(#forecastBand)"
              name="Confidence"
            />
            <Area
              type="monotone"
              dataKey="lowerBound"
              stroke="none"
              fill="url(#forecastBand)"
              name=" "
              legendType="none"
            />

            <Line
              type="monotone"
              dataKey="actual"
              stroke={CHART_COLORS.white}
              strokeWidth={2}
              dot={{ fill: CHART_COLORS.white, r: 2.5, strokeWidth: 0 }}
              name="Historical"
              connectNulls={false}
            />
            <Line
              type="monotone"
              dataKey="forecast"
              stroke={CHART_COLORS.amber}
              strokeWidth={2}
              strokeDasharray="6 3"
              dot={{ fill: CHART_COLORS.amber, r: 2.5, strokeWidth: 0 }}
              name="Forecast"
              connectNulls={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Data Table */}
      <div className="glass-card p-5">
        <h3 className="chart-title mb-4">Forecast Data Points</h3>
        <div className="max-h-64 overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-bg-card text-[11px] uppercase tracking-wider text-text-secondary">
              <tr>
                <th className="py-2.5 pr-4">Year</th>
                <th className="py-2.5 pr-4">Historical</th>
                <th className="py-2.5 pr-4">Forecast</th>
                <th className="py-2.5">Type</th>
              </tr>
            </thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.year} className="border-t border-border">
                  <td className="py-2 pr-4 font-mono text-sm text-text-primary">
                    {p.year}
                  </td>
                  <td className="py-2 pr-4 font-mono text-text-primary">
                    {p.actual != null ? formatKMB(p.actual, 1) : "—"}
                  </td>
                  <td className="py-2 pr-4 font-mono text-accent-amber">
                    {p.forecast != null && p.actual == null
                      ? formatKMB(p.forecast, 1)
                      : "—"}
                  </td>
                  <td className="py-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        p.actual != null
                          ? "bg-white/5 text-text-primary"
                          : "bg-accent-amber/10 text-accent-amber"
                      }`}
                    >
                      {p.actual != null ? "Actual" : "Projected"}
                    </span>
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
