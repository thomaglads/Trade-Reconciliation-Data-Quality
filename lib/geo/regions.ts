import type { Region } from "@/types";

export const REGIONS: Region[] = [
  {
    id: "US",
    name: "U.S.",
    states: [],
    center: [39.8, -98.5],
  },
  {
    id: "TX",
    name: "Texas",
    states: ["TX"],
    center: [31.0, -100.0],
  },
  {
    id: "NM",
    name: "New Mexico",
    states: ["NM"],
    center: [34.5, -106.0],
  },
  {
    id: "ND",
    name: "North Dakota",
    states: ["ND"],
    center: [47.5, -100.5],
  },
  {
    id: "AK",
    name: "Alaska",
    states: ["AK"],
    center: [64.0, -153.0],
  },
  {
    id: "CO",
    name: "Colorado",
    states: ["CO"],
    center: [39.0, -105.5],
  },
  {
    id: "OK",
    name: "Oklahoma",
    states: ["OK"],
    center: [35.5, -97.5],
  },
  {
    id: "CA",
    name: "California",
    states: ["CA"],
    center: [37.0, -120.0],
  },
  {
    id: "WY",
    name: "Wyoming",
    states: ["WY"],
    center: [43.0, -107.5],
  },
  {
    id: "LA",
    name: "Louisiana",
    states: ["LA"],
    center: [31.0, -92.0],
  },
  {
    id: "PA",
    name: "Pennsylvania",
    states: ["PA"],
    center: [41.0, -77.5],
  },
  {
    id: "UT",
    name: "Utah",
    states: ["UT"],
    center: [39.5, -111.5],
  },
  {
    id: "MT",
    name: "Montana",
    states: ["MT"],
    center: [47.0, -109.5],
  },
  {
    id: "WV",
    name: "West Virginia",
    states: ["WV"],
    center: [38.8, -80.5],
  },
  {
    id: "KS",
    name: "Kansas",
    states: ["KS"],
    center: [38.5, -98.0],
  },
  {
    id: "MS",
    name: "Mississippi",
    states: ["MS"],
    center: [32.75, -89.75],
  },
];

// Canonical state palette — matches lib/charts/theme.ts STATE_COLORS.
export const REGION_COLORS: Record<string, string> = {
  "U.S.": "#f59e0b",
  Texas: "#f59e0b",
  "North Dakota": "#3b82f6",
  "New Mexico": "#10b981",
  Alaska: "#8b5cf6",
  Colorado: "#f97316",
  Oklahoma: "#ec4899",
  California: "#06b6d4",
  Wyoming: "#14b8a6",
  Louisiana: "#6366f1",
  Pennsylvania: "#a3e635",
  Utah: "#eab308",
  Montana: "#a855f7",
  "West Virginia": "#f43f5e",
  Kansas: "#0ea5e9",
  Mississippi: "#84cc16",
};
