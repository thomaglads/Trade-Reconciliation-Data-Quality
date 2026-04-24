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
} from "recharts";
import { AlertTriangle, TrendingUp, TrendingDown } from "lucide-react";
import { useEIAData } from "@/hooks/useEIAData";
import { useForecast } from "@/hooks/useForecast";
import { useEnergyStore } from "@/stores/useEnergyStore";
import { getUniqueRegions } from "@/lib/forecasting/preprocessor";
import { DataLoading, DataError } from "@/components/shared/LoadingSpinner";

export default function ForecastingEngine() {
  const { isLoadingData, dataError } = useEIAData();
  const productionData = useEnergyStore((s) => s.productionData);
  const selectedYear = useEnergyStore((s) => s.selectedYear);
  const selectedRegion = useEnergyStore((s) => s.selectedRegion);
  const [forecastRegion, setForecastRegion] = useState("Texas");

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
          <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-widest text-text-muted">
            Region
          </label>
          <select
            value={forecastRegion}
            onChange={(e) => setForecastRegion(e.target.value)}
            className="glass-card-sm px-3 py-2 text-sm text-text-primary focus:border-accent-blue/30 focus:outline-none"
          >
            {regions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        {/* Methodology badges */}
        <div className="flex items-center gap-2">
          <span className="glass-card-sm px-3 py-1.5 text-[11px] font-semibold text-accent-blue">
            Linear Regression
          </span>
          <span
            className={`glass-card-sm px-3 py-1.5 font-mono text-[11px] font-semibold ${
              weakFit ? "text-accent-red" : "text-accent-green"
            }`}
          >
            R² = {r2Display}
          </span>
          <span
            className={`glass-card-sm flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold ${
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
        <div className="flex items-center gap-3 rounded-lg border border-accent-amber/20 bg-accent-amber/5 px-4 py-3">
          <AlertTriangle size={16} className="text-accent-amber" />
          <p className="text-sm text-accent-amber">
            Weak trend (R² = {r2Display}). Forecast may be unreliable for{" "}
            {forecastRegion}.
          </p>
        </div>
      )}

      {/* Year context */}
      <div className="flex items-center gap-3 text-xs text-text-muted">
        <span>Historical up to</span>
        <span className="font-mono font-bold text-accent-blue">
          {selectedYear}
        </span>
        <span className="h-3 w-px bg-border" />
        <span>Forecast through 2035</span>
      </div>

      {/* Chart */}
      <div className="glass-card p-5">
        <h2 className="mb-5 text-xs font-semibold uppercase tracking-widest text-text-muted">
          {forecastRegion} — Production Forecast
        </h2>
        <ResponsiveContainer width="100%" height={450}>
          <ComposedChart data={points}>
            <defs>
              <linearGradient id="forecastGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00D1FF" stopOpacity={0.12} />
                <stop offset="100%" stopColor="#00D1FF" stopOpacity={0} />
              </linearGradient>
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
            <Legend wrapperStyle={{ fontSize: 11, color: "#8892a4" }} />

            <Area
              type="monotone"
              dataKey="upperBound"
              stroke="none"
              fill="url(#forecastGrad)"
              name="Confidence"
            />
            <Area
              type="monotone"
              dataKey="lowerBound"
              stroke="none"
              fill="url(#forecastGrad)"
              name=" "
            />

            <Line
              type="monotone"
              dataKey="actual"
              stroke="#00E59B"
              strokeWidth={2}
              dot={{ fill: "#00E59B", r: 2.5, strokeWidth: 0 }}
              name="Historical"
              connectNulls={false}
            />
            <Line
              type="monotone"
              dataKey="forecast"
              stroke="#00D1FF"
              strokeWidth={2}
              strokeDasharray="6 3"
              dot={{ fill: "#00D1FF", r: 2.5, strokeWidth: 0 }}
              name="Forecast"
              connectNulls={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Data Table */}
      <div className="glass-card p-5">
        <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest text-text-muted">
          Forecast Data Points
        </h3>
        <div className="max-h-64 overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-bg-card text-[11px] uppercase tracking-wider text-text-muted">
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
                  <td className="py-2 pr-4 font-mono text-accent-green">
                    {p.actual != null ? (p.actual / 1000).toFixed(1) : "—"}
                  </td>
                  <td className="py-2 pr-4 font-mono text-accent-blue">
                    {p.forecast != null && p.actual == null
                      ? (p.forecast / 1000).toFixed(1)
                      : "—"}
                  </td>
                  <td className="py-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        p.actual != null
                          ? "bg-accent-green/10 text-accent-green"
                          : "bg-accent-blue/10 text-accent-blue"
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
