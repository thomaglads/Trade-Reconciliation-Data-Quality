"use client";

import { useMemo, useState } from "react";
import { Database, ChevronDown, ChevronUp, CheckCircle2 } from "lucide-react";
import { useEnergyStore } from "@/stores/useEnergyStore";
import {
  aggregateToAnnual,
  interpolateMissing,
} from "@/lib/forecasting/preprocessor";
import { generateForecast } from "@/lib/forecasting/linear-regression";
import { formatKMB, stateColor } from "@/lib/charts/theme";

interface DataVerificationProps {
  regions: string[];
}

export default function DataVerification({ regions }: DataVerificationProps) {
  const productionData = useEnergyStore((s) => s.productionData);
  const selectedYear = useEnergyStore((s) => s.selectedYear);
  const [expandedRegion, setExpandedRegion] = useState<string | null>(
    regions[0] ?? null
  );

  const verifications = useMemo(() => {
    if (productionData.length === 0) return [];
    return regions.map((region) => {
      const annual = aggregateToAnnual(productionData, region);
      const filled = interpolateMissing(annual);
      const { points, regression } = generateForecast(filled, selectedYear);

      const rawPoints = annual;
      const rawLatest = rawPoints.length > 0 ? rawPoints[rawPoints.length - 1] : null;
      const baseYear = selectedYear - 1;
      const forecastYear = selectedYear;

      const basePoint = points.find((p) => p.year === baseYear);
      const forecastPoint = points.find((p) => p.year === forecastYear);
      const baseValue = basePoint?.actual ?? basePoint?.forecast ?? null;
      const forecastValue =
        forecastPoint?.forecast ?? forecastPoint?.actual ?? null;

      const growthRatePct =
        baseValue != null && baseValue > 0 && forecastValue != null
          ? ((forecastValue - baseValue) / baseValue) * 100
          : null;

      return {
        region,
        rawPointCount: rawPoints.length,
        rawLatest,
        rawAllYears: rawPoints,
        regression,
        baseYear,
        baseValue,
        forecastYear,
        forecastValue,
        growthRatePct,
      };
    });
  }, [productionData, regions, selectedYear]);

  if (verifications.length === 0) return null;

  return (
    <div className="glass-card p-5">
      <div className="mb-4 flex items-center gap-3">
        <Database size={16} className="text-accent-amber" />
        <h3 className="chart-title">Data Verification · EIA Source Trace</h3>
        <span className="ml-auto flex items-center gap-1.5 rounded-md border border-accent-green/30 bg-accent-green/5 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-accent-green">
          <CheckCircle2 size={11} /> Live EIA API
        </span>
      </div>
      <p className="mb-4 text-xs text-text-secondary">
        Every KPI traces back to the raw EIA Open Data API. Expand a region to
        see the source number, the linear-regression step-by-step, and the
        YoY formula used to reach the projected value.
      </p>

      <div className="space-y-2">
        {verifications.map((v) => {
          const expanded = expandedRegion === v.region;
          return (
            <div
              key={v.region}
              className="overflow-hidden rounded-lg border border-white/5 bg-bg-deep"
            >
              <button
                onClick={() => setExpandedRegion(expanded ? null : v.region)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-white/5"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: stateColor(v.region) }}
                />
                <span className="font-medium text-text-primary">
                  {v.region}
                </span>
                <span className="ml-auto flex items-center gap-4 font-mono text-xs">
                  <span className="text-text-secondary">
                    Raw {v.rawLatest?.[0] ?? "—"}:{" "}
                    <span className="text-accent-amber">
                      {v.rawLatest ? formatKMB(v.rawLatest[1]) : "—"}
                    </span>
                  </span>
                  <span className="text-text-secondary">
                    → {v.forecastYear}:{" "}
                    <span className="text-accent-amber">
                      {v.forecastValue != null
                        ? formatKMB(v.forecastValue)
                        : "—"}
                    </span>
                  </span>
                  {expanded ? (
                    <ChevronUp size={14} className="text-text-secondary" />
                  ) : (
                    <ChevronDown size={14} className="text-text-secondary" />
                  )}
                </span>
              </button>

              {expanded && (
                <div className="border-t border-white/5 px-4 py-4">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    {/* Raw EIA */}
                    <div>
                      <p className="label-caps mb-2 text-accent-amber">
                        1. Raw EIA Source
                      </p>
                      <div className="space-y-1 font-mono text-xs text-text-primary">
                        <Row label="Latest year">
                          {v.rawLatest?.[0] ?? "—"}
                        </Row>
                        <Row label={`Raw ${v.rawLatest?.[0] ?? ""} production`}>
                          {v.rawLatest
                            ? `${v.rawLatest[1].toLocaleString()} bbl`
                            : "—"}
                        </Row>
                        <Row label="Data points">
                          {v.rawPointCount} annual records
                        </Row>
                        <Row label="Endpoint">
                          <span className="text-[10px] text-text-secondary">
                            petroleum/crd/crpdn
                          </span>
                        </Row>
                      </div>
                    </div>

                    {/* Linear Regression step-by-step */}
                    <div>
                      <p className="label-caps mb-2 text-accent-amber">
                        2. Forecast {v.forecastYear} · Step by Step
                      </p>
                      <div className="space-y-1 font-mono text-xs text-text-primary">
                        <Row label="slope (m)">
                          {v.regression.slope.toExponential(3)}
                        </Row>
                        <Row label="intercept (b)">
                          {v.regression.intercept.toExponential(3)}
                        </Row>
                        <Row label="R²">
                          <span
                            className={
                              v.regression.rSquared >= 0.3
                                ? "text-accent-green"
                                : "text-accent-red"
                            }
                          >
                            {v.regression.rSquared.toFixed(3)}
                          </span>
                        </Row>
                        <div className="mt-2 rounded-md border border-accent-amber/20 bg-accent-amber/5 p-2 text-[11px] leading-relaxed">
                          <div className="text-accent-amber">
                            y = m × year + b
                          </div>
                          <div className="mt-1 text-text-secondary">
                            = {v.regression.slope.toExponential(2)} ×{" "}
                            {v.forecastYear} +{" "}
                            {v.regression.intercept.toExponential(2)}
                          </div>
                          <div className="mt-1 text-accent-amber">
                            ={" "}
                            {v.forecastValue != null
                              ? `${Math.round(v.forecastValue).toLocaleString()} bbl`
                              : "—"}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* YoY Formula */}
                    <div>
                      <p className="label-caps mb-2 text-accent-amber">
                        3. {v.baseYear} actual × (1 + growth rate)
                      </p>
                      <div className="space-y-1 font-mono text-xs text-text-primary">
                        <Row label={`${v.baseYear} actual`}>
                          {v.baseValue != null
                            ? `${Math.round(v.baseValue).toLocaleString()} bbl`
                            : "—"}
                        </Row>
                        <Row label="Growth rate">
                          <span
                            className={
                              (v.growthRatePct ?? 0) >= 0
                                ? "text-accent-green"
                                : "text-accent-red"
                            }
                          >
                            {v.growthRatePct != null
                              ? `${v.growthRatePct >= 0 ? "+" : ""}${v.growthRatePct.toFixed(2)}%`
                              : "—"}
                          </span>
                        </Row>
                        <div className="mt-2 rounded-md border border-accent-amber/20 bg-accent-amber/5 p-2 text-[11px] leading-relaxed">
                          <div className="text-accent-amber">
                            {v.forecastYear} = {v.baseYear} × (1 + g)
                          </div>
                          <div className="mt-1 text-text-secondary">
                            ={" "}
                            {v.baseValue != null
                              ? Math.round(v.baseValue).toLocaleString()
                              : "—"}{" "}
                            × (1 +{" "}
                            {v.growthRatePct != null
                              ? (v.growthRatePct / 100).toFixed(4)
                              : "—"}
                            )
                          </div>
                          <div className="mt-1 text-accent-amber">
                            ={" "}
                            {v.forecastValue != null
                              ? `${Math.round(v.forecastValue).toLocaleString()} bbl`
                              : "—"}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Historical data table for full trace */}
                  <details className="mt-4">
                    <summary className="cursor-pointer text-[11px] font-semibold uppercase tracking-wider text-text-secondary hover:text-accent-amber">
                      Show all raw EIA annual points ({v.rawAllYears.length})
                    </summary>
                    <div className="mt-2 max-h-48 overflow-auto rounded-md border border-white/5 bg-bg-card">
                      <table className="w-full text-left font-mono text-[11px]">
                        <thead className="sticky top-0 bg-bg-card text-text-secondary">
                          <tr>
                            <th className="px-3 py-1.5">Year</th>
                            <th className="px-3 py-1.5 text-right">
                              Production (bbl)
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {v.rawAllYears.map(([year, val]) => (
                            <tr
                              key={year}
                              className="border-t border-white/5 text-text-primary"
                            >
                              <td className="px-3 py-1">{year}</td>
                              <td className="px-3 py-1 text-right text-accent-amber">
                                {val.toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </details>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <span className="text-[11px] text-text-secondary">{label}</span>
      <span className="text-right">{children}</span>
    </div>
  );
}
