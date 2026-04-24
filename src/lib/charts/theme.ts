// Shared chart theme — applied across every Recharts instance so the app
// has one consistent premium look.

export const CHART_COLORS = {
  amber: "#f59e0b",
  green: "#22c55e",
  red: "#ef4444",
  white: "#f8fafc",
  gray: "#94a3b8",
  slate: "#1e293b",
  bgDeep: "#0a0a0a",
  tooltipBg: "#0f172a",
  grid: "#1e293b",
  blue: "#3b82f6",
  emerald: "#10b981",
  purple: "#8b5cf6",
  orange: "#f97316",
  pink: "#ec4899",
  cyan: "#06b6d4",
} as const;

// Per-state color palette used on the Production chart (and other state
// breakdowns). Oil-field inspired spectrum with amber as the flagship.
export const STATE_COLORS: Record<string, string> = {
  Texas: CHART_COLORS.amber,
  "North Dakota": CHART_COLORS.blue,
  "New Mexico": CHART_COLORS.emerald,
  Alaska: CHART_COLORS.purple,
  Colorado: CHART_COLORS.orange,
  Oklahoma: CHART_COLORS.pink,
  California: CHART_COLORS.cyan,
  Wyoming: "#14b8a6",
  Louisiana: "#6366f1",
  Pennsylvania: "#a3e635",
  Utah: "#eab308",
  Montana: "#a855f7",
  "West Virginia": "#f43f5e",
  Kansas: "#0ea5e9",
  Mississippi: "#84cc16",
  "U.S.": CHART_COLORS.amber,
};

export function stateColor(region: string): string {
  return STATE_COLORS[region] ?? CHART_COLORS.amber;
}

// Format a number with K/M/B suffix for Y-axis ticks and tooltips.
export function formatKMB(value: number, decimals = 1): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(decimals)}B`;
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(decimals)}M`;
  if (abs >= 1_000) return `${(value / 1_000).toFixed(decimals)}K`;
  return value.toFixed(abs < 10 ? decimals : 0);
}

export function formatMoneyKMB(value: number, decimals = 1): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000_000) return `${sign}$${(abs / 1_000_000_000).toFixed(decimals)}B`;
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(decimals)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(decimals)}K`;
  return `${sign}$${abs.toFixed(abs < 10 ? decimals : 0)}`;
}

// Recharts prop bundles ----------------------------------------------------

export const AXIS_TICK = {
  fill: CHART_COLORS.white,
  fontSize: 12,
  fontWeight: 500,
};

export const AXIS_STROKE = CHART_COLORS.gray;

export const AXIS_PROPS = {
  tick: AXIS_TICK,
  stroke: AXIS_STROKE,
  tickLine: { stroke: AXIS_STROKE },
  axisLine: { stroke: AXIS_STROKE },
};

export const GRID_PROPS = {
  stroke: CHART_COLORS.grid,
  strokeDasharray: "3 3",
  vertical: false,
};

export const TOOLTIP_CONTENT_STYLE: React.CSSProperties = {
  backgroundColor: CHART_COLORS.tooltipBg,
  border: `1px solid ${CHART_COLORS.amber}`,
  borderRadius: 8,
  color: CHART_COLORS.white,
  fontSize: 12,
  boxShadow: "0 10px 32px rgba(0,0,0,0.5), 0 0 0 1px rgba(245,158,11,0.12)",
  padding: "10px 12px",
};

export const TOOLTIP_LABEL_STYLE: React.CSSProperties = {
  color: CHART_COLORS.amber,
  fontSize: 10,
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "0.08em",
  marginBottom: 6,
};

export const TOOLTIP_ITEM_STYLE: React.CSSProperties = {
  color: CHART_COLORS.white,
  fontSize: 12,
};

export const LEGEND_PROPS = {
  wrapperStyle: {
    color: CHART_COLORS.white,
    fontSize: 12,
    paddingTop: 12,
  },
  iconType: "circle" as const,
  align: "center" as const,
  verticalAlign: "bottom" as const,
};
