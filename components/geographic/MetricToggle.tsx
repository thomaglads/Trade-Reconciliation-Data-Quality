"use client";

import { Activity, TrendingUp, TrendingDown, Gauge } from "lucide-react";

export type MapMetric = "production" | "growth" | "decline" | "consistency";

const OPTIONS: {
  id: MapMetric;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}[] = [
  { id: "production", label: "Production", icon: Activity },
  { id: "growth", label: "Growth", icon: TrendingUp },
  { id: "decline", label: "Decline", icon: TrendingDown },
  { id: "consistency", label: "Consistency", icon: Gauge },
];

export default function MetricToggle({
  value,
  onChange,
}: {
  value: MapMetric;
  onChange: (m: MapMetric) => void;
}) {
  return (
    <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-bg-card p-1">
      {OPTIONS.map((opt) => {
        const Icon = opt.icon;
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            onClick={() => onChange(opt.id)}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-all ${
              active
                ? "bg-accent-amber/15 text-accent-amber"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            <Icon size={12} />
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
