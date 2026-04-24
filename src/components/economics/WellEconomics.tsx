"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ComposedChart,
  Legend,
  ReferenceLine,
} from "recharts";
import {
  DollarSign,
  Gauge,
  TrendingUp,
  Clock,
  Droplet,
  Percent,
  MapPin,
} from "lucide-react";
import { useEnergyStore } from "@/stores/useEnergyStore";
import {
  computeWellEconomics,
  getRegionalDefaults,
  type WellEconomicsInputs,
} from "@/lib/calculations/well-economics";
import {
  AXIS_PROPS,
  GRID_PROPS,
  TOOLTIP_CONTENT_STYLE,
  TOOLTIP_LABEL_STYLE,
  TOOLTIP_ITEM_STYLE,
  LEGEND_PROPS,
  CHART_COLORS,
  formatKMB,
  formatMoneyKMB,
} from "@/lib/charts/theme";

const DEFAULT_INPUTS: WellEconomicsInputs = {
  initialProduction: 500,
  declineRate: 8,
  dncCost: 8.0,
  loe: 12,
  oilPrice: 75,
  projectLife: 20,
  workingInterest: 100,
  nri: 80,
  discountRate: 10,
};

export default function WellEconomics() {
  const selectedRegion = useEnergyStore((s) => s.selectedRegion);
  const [inputs, setInputs] = useState<WellEconomicsInputs>(DEFAULT_INPUTS);
  const [appliedRegion, setAppliedRegion] = useState<string | null>(null);

  useEffect(() => {
    if (selectedRegion && selectedRegion !== appliedRegion) {
      const d = getRegionalDefaults(selectedRegion);
      setInputs((prev) => ({
        ...prev,
        initialProduction: d.initialProduction,
        declineRate: d.declineRate,
        dncCost: d.dncCost,
        loe: d.loe,
      }));
      setAppliedRegion(selectedRegion);
    }
  }, [selectedRegion, appliedRegion]);

  const result = useMemo(() => computeWellEconomics(inputs), [inputs]);

  const productionChartData = useMemo(
    () =>
      result.points.map((p) => ({
        month: p.month,
        production: Math.round(p.production),
        cumulative: Math.round(p.cumulativeProduction),
      })),
    [result.points]
  );

  const cashFlowChartData = useMemo(
    () =>
      result.points.map((p) => ({
        month: p.month,
        revenue: Math.round(p.revenue),
        costs: Math.round(p.costs),
        cashFlow: Math.round(p.cashFlow),
        cumulative: Math.round(p.cumulativeCashFlow),
      })),
    [result.points]
  );

  const update = <K extends keyof WellEconomicsInputs>(
    key: K,
    value: WellEconomicsInputs[K]
  ) => {
    setInputs((prev) => ({ ...prev, [key]: value }));
  };

  const resetDefaults = () => {
    setInputs(DEFAULT_INPUTS);
    setAppliedRegion(null);
  };

  return (
    <div className="space-y-6">
      {selectedRegion && (
        <div className="flex items-center gap-3 rounded-lg border border-accent-amber/30 bg-accent-amber/5 px-4 py-2.5">
          <MapPin size={14} className="text-accent-amber" />
          <span className="text-sm text-text-secondary">
            Regional defaults applied for{" "}
            <span className="font-semibold text-accent-amber">
              {selectedRegion}
            </span>
          </span>
          <button
            onClick={resetDefaults}
            className="ml-auto rounded-md border border-border px-2.5 py-1 text-[11px] text-text-secondary hover:text-text-primary"
          >
            Reset to generic
          </button>
        </div>
      )}

      {/* Output KPI cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
        <OutputCard
          icon={<Droplet size={14} />}
          label="EUR"
          value={formatKMB(result.eur / 1000, 1)}
          unit="Mbbl"
          tone="amber"
        />
        <OutputCard
          icon={<DollarSign size={14} />}
          label="NPV @ 10%"
          value={`${(result.npv / 1_000_000).toFixed(2)}`}
          unit="$M"
          tone={result.npv >= 0 ? "green" : "red"}
        />
        <OutputCard
          icon={<Percent size={14} />}
          label="IRR"
          value={result.irr === null ? "—" : `${result.irr.toFixed(1)}%`}
          unit="annualized"
          tone={
            result.irr !== null && result.irr >= inputs.discountRate
              ? "green"
              : "red"
          }
        />
        <OutputCard
          icon={<Clock size={14} />}
          label="Payback"
          value={
            result.paybackMonths === null
              ? "never"
              : `${result.paybackMonths}`
          }
          unit="months"
          tone="amber"
        />
        <OutputCard
          icon={<TrendingUp size={14} />}
          label="Peak Revenue"
          value={formatMoneyKMB(result.peakRevenue, 1)}
          unit="per month"
          tone="amber"
        />
        <OutputCard
          icon={<Gauge size={14} />}
          label="Total Revenue"
          value={formatMoneyKMB(result.totalRevenue, 1)}
          unit="life of well"
          tone="amber"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Inputs panel */}
        <div className="glass-card p-5 lg:col-span-1">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="chart-title">Well Inputs</h3>
            <button
              onClick={resetDefaults}
              className="text-[10px] font-bold uppercase tracking-widest text-accent-amber hover:text-accent-amber/80"
            >
              Reset
            </button>
          </div>

          <div className="space-y-4">
            <InputField
              label="Initial Production"
              value={inputs.initialProduction}
              onChange={(v) => update("initialProduction", v)}
              unit="bbl/day"
              min={0}
              max={5000}
              step={10}
            />
            <InputField
              label="Decline Rate"
              value={inputs.declineRate}
              onChange={(v) => update("declineRate", v)}
              unit="%/month"
              min={0}
              max={30}
              step={0.1}
            />
            <InputField
              label="D&C Cost"
              value={inputs.dncCost}
              onChange={(v) => update("dncCost", v)}
              unit="$M"
              min={0}
              max={50}
              step={0.1}
            />
            <InputField
              label="Lease Operating Expense"
              value={inputs.loe}
              onChange={(v) => update("loe", v)}
              unit="$/bbl"
              min={0}
              max={100}
              step={0.5}
            />
            <InputField
              label="Oil Price (WTI)"
              value={inputs.oilPrice}
              onChange={(v) => update("oilPrice", v)}
              unit="$/bbl"
              min={0}
              max={250}
              step={1}
            />
            <InputField
              label="Project Life"
              value={inputs.projectLife}
              onChange={(v) => update("projectLife", v)}
              unit="years"
              min={1}
              max={40}
              step={1}
            />
            <InputField
              label="Working Interest"
              value={inputs.workingInterest}
              onChange={(v) => update("workingInterest", v)}
              unit="%"
              min={0}
              max={100}
              step={1}
            />
            <InputField
              label="NRI"
              value={inputs.nri}
              onChange={(v) => update("nri", v)}
              unit="%"
              min={0}
              max={100}
              step={0.5}
            />
            <InputField
              label="Discount Rate"
              value={inputs.discountRate}
              onChange={(v) => update("discountRate", v)}
              unit="%/yr"
              min={0}
              max={30}
              step={0.5}
            />
          </div>
        </div>

        {/* Charts */}
        <div className="space-y-6 lg:col-span-2">
          <div className="glass-card p-5">
            <h3 className="chart-title mb-4">
              Production Decline Curve (Arps Exponential)
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <ComposedChart
                data={productionChartData}
                margin={{ top: 10, right: 30, bottom: 18, left: 0 }}
              >
                <defs>
                  <linearGradient id="declineGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={CHART_COLORS.amber} stopOpacity={0.22} />
                    <stop offset="100%" stopColor={CHART_COLORS.amber} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid {...GRID_PROPS} />
                <XAxis
                  dataKey="month"
                  {...AXIS_PROPS}
                  label={{
                    value: "Month",
                    position: "insideBottom",
                    offset: -8,
                    fill: CHART_COLORS.white,
                    fontSize: 12,
                  }}
                />
                <YAxis
                  yAxisId="left"
                  {...AXIS_PROPS}
                  width={60}
                  tickFormatter={(v: number) => formatKMB(v, 0)}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  {...AXIS_PROPS}
                  width={60}
                  tickFormatter={(v: number) => formatKMB(v, 0)}
                />
                <Tooltip
                  contentStyle={TOOLTIP_CONTENT_STYLE}
                  labelStyle={TOOLTIP_LABEL_STYLE}
                  itemStyle={TOOLTIP_ITEM_STYLE}
                  formatter={(value, name) => [
                    `${formatKMB(Number(value))} bbl`,
                    String(name),
                  ]}
                  labelFormatter={(v) => `Month ${v}`}
                />
                <Legend {...LEGEND_PROPS} />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="production"
                  stroke={CHART_COLORS.amber}
                  strokeWidth={2}
                  dot={false}
                  name="Monthly Production"
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="cumulative"
                  stroke={CHART_COLORS.white}
                  strokeWidth={2}
                  strokeDasharray="5 3"
                  dot={false}
                  name="Cumulative (EUR)"
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="glass-card p-5">
            <h3 className="chart-title mb-4">Cash Flow Waterfall</h3>
            <ResponsiveContainer width="100%" height={300}>
              <ComposedChart
                data={cashFlowChartData}
                margin={{ top: 10, right: 30, bottom: 18, left: 0 }}
              >
                <CartesianGrid {...GRID_PROPS} />
                <XAxis
                  dataKey="month"
                  {...AXIS_PROPS}
                  label={{
                    value: "Month",
                    position: "insideBottom",
                    offset: -8,
                    fill: CHART_COLORS.white,
                    fontSize: 12,
                  }}
                />
                <YAxis
                  {...AXIS_PROPS}
                  width={70}
                  tickFormatter={(v: number) => formatMoneyKMB(v, 0)}
                />
                <Tooltip
                  contentStyle={TOOLTIP_CONTENT_STYLE}
                  labelStyle={TOOLTIP_LABEL_STYLE}
                  itemStyle={TOOLTIP_ITEM_STYLE}
                  formatter={(value, name) => [
                    formatMoneyKMB(Number(value), 2),
                    String(name),
                  ]}
                  labelFormatter={(v) => `Month ${v}`}
                />
                <Legend {...LEGEND_PROPS} />
                <ReferenceLine
                  y={0}
                  stroke={CHART_COLORS.white}
                  strokeDasharray="4 3"
                  strokeWidth={1.5}
                  label={{
                    value: "Break-even",
                    fill: CHART_COLORS.white,
                    fontSize: 10,
                    position: "insideTopRight",
                  }}
                />
                <Bar
                  dataKey="revenue"
                  fill={CHART_COLORS.green}
                  fillOpacity={0.75}
                  name="Revenue"
                />
                <Bar
                  dataKey="costs"
                  fill={CHART_COLORS.red}
                  fillOpacity={0.75}
                  name="Costs"
                />
                <Line
                  type="monotone"
                  dataKey="cashFlow"
                  stroke={CHART_COLORS.white}
                  strokeWidth={2}
                  dot={false}
                  name="Net Cash Flow"
                />
                <Line
                  type="monotone"
                  dataKey="cumulative"
                  stroke={CHART_COLORS.amber}
                  strokeWidth={2}
                  strokeDasharray="5 3"
                  dot={false}
                  name="Cumulative CF"
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

function InputField({
  label,
  value,
  onChange,
  unit,
  min,
  max,
  step,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  unit: string;
  min: number;
  max: number;
  step: number;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <label className="label-caps">{label}</label>
        <span className="text-[10px] text-text-secondary">{unit}</span>
      </div>
      <div className="flex items-center gap-2">
        <input
          type="number"
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (Number.isFinite(v)) onChange(v);
          }}
          className="w-24 rounded-md border border-white/5 bg-bg-deep px-2 py-1.5 font-mono text-sm text-accent-amber focus:border-accent-amber/60 focus:outline-none"
        />
        <input
          type="range"
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => onChange(Number(e.target.value))}
          className="flex-1"
          style={{ accentColor: "#f59e0b" }}
        />
      </div>
    </div>
  );
}

function OutputCard({
  icon,
  label,
  value,
  unit,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  unit: string;
  tone: "green" | "red" | "amber";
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
      className={`rounded-lg border border-white/5 bg-bg-card p-4 border-l-[3px] ${borderColor}`}
    >
      <div className="flex items-center justify-between">
        <p className="label-caps">{label}</p>
        <div className={toneColor}>{icon}</div>
      </div>
      <p className={`mt-2 font-mono text-xl font-bold ${toneColor}`}>{value}</p>
      <p className="mt-0.5 text-[10px] text-text-secondary">{unit}</p>
    </div>
  );
}
