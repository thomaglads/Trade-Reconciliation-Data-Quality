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

function fmtMoney(n: number, decimals = 2): string {
  if (Math.abs(n) >= 1_000_000)
    return `$${(n / 1_000_000).toFixed(decimals)}M`;
  if (Math.abs(n) >= 1_000) return `$${(n / 1_000).toFixed(decimals)}K`;
  return `$${n.toFixed(decimals)}`;
}

function fmtNum(n: number, decimals = 1): string {
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(decimals)}M`;
  if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(decimals)}K`;
  return n.toFixed(decimals);
}

export default function WellEconomics() {
  const selectedRegion = useEnergyStore((s) => s.selectedRegion);
  const [inputs, setInputs] = useState<WellEconomicsInputs>(DEFAULT_INPUTS);
  const [appliedRegion, setAppliedRegion] = useState<string | null>(null);

  // Pre-fill defaults when a region is selected (from Map tab)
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
            className="ml-auto rounded-md border border-border px-2.5 py-1 text-[11px] text-text-muted hover:text-text-primary"
          >
            Reset to generic
          </button>
        </div>
      )}

      {/* Output KPI cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
        <OutputCard
          icon={<Droplet size={16} />}
          label="EUR"
          value={fmtNum(result.eur / 1000, 1)}
          unit="Mbbl"
          accent="blue"
        />
        <OutputCard
          icon={<DollarSign size={16} />}
          label="NPV @ 10%"
          value={`${(result.npv / 1_000_000).toFixed(2)}`}
          unit="$M"
          accent={result.npv >= 0 ? "green" : "red"}
        />
        <OutputCard
          icon={<Percent size={16} />}
          label="IRR"
          value={result.irr === null ? "—" : `${result.irr.toFixed(1)}%`}
          unit="annualized"
          accent={
            result.irr !== null && result.irr >= inputs.discountRate
              ? "green"
              : "red"
          }
        />
        <OutputCard
          icon={<Clock size={16} />}
          label="Payback"
          value={
            result.paybackMonths === null
              ? "never"
              : `${result.paybackMonths}`
          }
          unit="months"
          accent="amber"
        />
        <OutputCard
          icon={<TrendingUp size={16} />}
          label="Peak Revenue"
          value={fmtMoney(result.peakRevenue, 0)}
          unit="per month"
          accent="amber"
        />
        <OutputCard
          icon={<Gauge size={16} />}
          label="Total Revenue"
          value={fmtMoney(result.totalRevenue, 1)}
          unit="life of well"
          accent="amber"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Inputs panel */}
        <div className="glass-card p-5 lg:col-span-1">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-text-muted">
              Well Inputs
            </h3>
            <button
              onClick={resetDefaults}
              className="text-[10px] font-semibold text-accent-amber hover:text-accent-amber/80"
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
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest text-text-muted">
              Production Decline Curve (Arps Exponential)
            </h3>
            <ResponsiveContainer width="100%" height={280}>
              <ComposedChart data={productionChartData}>
                <defs>
                  <linearGradient id="prodGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FFB224" stopOpacity={0.18} />
                    <stop offset="100%" stopColor="#FFB224" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.04)"
                />
                <XAxis
                  dataKey="month"
                  tick={{ fill: "#4a5568", fontSize: 11 }}
                  stroke="rgba(255,255,255,0.04)"
                  tickLine={false}
                  label={{
                    value: "Month",
                    position: "insideBottom",
                    offset: -5,
                    style: { fill: "#4a5568", fontSize: 10 },
                  }}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fill: "#4a5568", fontSize: 11 }}
                  stroke="rgba(255,255,255,0.04)"
                  tickLine={false}
                  tickFormatter={(v: number) => `${fmtNum(v, 0)}`}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fill: "#4a5568", fontSize: 11 }}
                  stroke="rgba(255,255,255,0.04)"
                  tickLine={false}
                  tickFormatter={(v: number) => `${fmtNum(v, 0)}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#151921",
                    border: "1px solid rgba(255,255,255,0.06)",
                    borderRadius: 10,
                    color: "#e8ecf4",
                    fontSize: 12,
                  }}
                  formatter={(value, name) => [
                    `${fmtNum(Number(value))} bbl`,
                    String(name),
                  ]}
                />
                <Legend wrapperStyle={{ fontSize: 11, color: "#8892a4" }} />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="production"
                  stroke="#FFB224"
                  strokeWidth={2}
                  dot={false}
                  name="Monthly Production"
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="cumulative"
                  stroke="#00D1FF"
                  strokeWidth={2}
                  strokeDasharray="5 3"
                  dot={false}
                  name="Cumulative (EUR)"
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="glass-card p-5">
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest text-text-muted">
              Cash Flow Waterfall
            </h3>
            <ResponsiveContainer width="100%" height={280}>
              <ComposedChart data={cashFlowChartData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.04)"
                />
                <XAxis
                  dataKey="month"
                  tick={{ fill: "#4a5568", fontSize: 11 }}
                  stroke="rgba(255,255,255,0.04)"
                  tickLine={false}
                  label={{
                    value: "Month",
                    position: "insideBottom",
                    offset: -5,
                    style: { fill: "#4a5568", fontSize: 10 },
                  }}
                />
                <YAxis
                  tick={{ fill: "#4a5568", fontSize: 11 }}
                  stroke="rgba(255,255,255,0.04)"
                  tickLine={false}
                  tickFormatter={(v: number) => `${fmtMoney(v, 0)}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#151921",
                    border: "1px solid rgba(255,255,255,0.06)",
                    borderRadius: 10,
                    color: "#e8ecf4",
                    fontSize: 12,
                  }}
                  formatter={(value, name) => [
                    fmtMoney(Number(value), 2),
                    String(name),
                  ]}
                />
                <Legend wrapperStyle={{ fontSize: 11, color: "#8892a4" }} />
                <ReferenceLine
                  y={0}
                  stroke="#FF4D6A"
                  strokeDasharray="3 3"
                  label={{
                    value: "Break-even",
                    fill: "#FF4D6A",
                    fontSize: 10,
                    position: "insideTopRight",
                  }}
                />
                <Bar
                  dataKey="revenue"
                  fill="#00E59B"
                  fillOpacity={0.6}
                  name="Revenue"
                />
                <Bar
                  dataKey="costs"
                  fill="#FF4D6A"
                  fillOpacity={0.6}
                  name="Costs"
                />
                <Line
                  type="monotone"
                  dataKey="cashFlow"
                  stroke="#FFB224"
                  strokeWidth={2}
                  dot={false}
                  name="Net Cash Flow"
                />
                <Line
                  type="monotone"
                  dataKey="cumulative"
                  stroke="#00D1FF"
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
        <label className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">
          {label}
        </label>
        <span className="text-[10px] text-text-muted">{unit}</span>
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
          className="w-24 rounded-md border border-border bg-bg-deep px-2 py-1.5 font-mono text-sm text-accent-amber focus:border-accent-amber/50 focus:outline-none"
        />
        <input
          type="range"
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => onChange(Number(e.target.value))}
          className="flex-1 accent-amber-500"
          style={{ accentColor: "#FFB224" }}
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
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  unit: string;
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
    <div className={`glass-card border p-4 ${glowMap[accent]}`}>
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">
          {label}
        </p>
        <div
          className={`flex h-6 w-6 items-center justify-center rounded-lg ${iconBgMap[accent]} ${textMap[accent]}`}
        >
          {icon}
        </div>
      </div>
      <p className={`mt-2 font-mono text-xl font-bold ${textMap[accent]}`}>
        {value}
      </p>
      <p className="mt-0.5 text-[10px] text-text-muted">{unit}</p>
    </div>
  );
}
