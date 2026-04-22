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
];

export const REGION_COLORS: Record<string, string> = {
  "U.S.": "#3b82f6",
  Texas: "#ef4444",
  "New Mexico": "#f59e0b",
  "North Dakota": "#22c55e",
  Alaska: "#06b6d4",
  Colorado: "#8b5cf6",
  Oklahoma: "#ec4899",
  California: "#f97316",
  Wyoming: "#14b8a6",
  Louisiana: "#6366f1",
  Pennsylvania: "#a3e635",
};
