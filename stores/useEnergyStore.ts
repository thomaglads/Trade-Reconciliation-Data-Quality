"use client";

import { create } from "zustand";
import type {
  TabId,
  ProductionDataPoint,
  ForecastPoint,
  KPISet,
  ChatMessage,
} from "@/types";

interface EnergyState {
  // Navigation
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;

  // Global controls
  selectedYear: number;
  setSelectedYear: (year: number) => void;
  selectedRegions: string[];
  toggleRegion: (region: string) => void;
  setSelectedRegions: (regions: string[]) => void;
  selectedRegion: string | null;
  setSelectedRegion: (region: string | null) => void;

  // EIA data cache
  productionData: ProductionDataPoint[];
  setProductionData: (data: ProductionDataPoint[]) => void;
  dataLastUpdated: string | null;
  setDataLastUpdated: (ts: string) => void;
  isLoadingData: boolean;
  setIsLoadingData: (v: boolean) => void;
  dataError: string | null;
  setDataError: (err: string | null) => void;

  // FRED WTI price (live, $/bbl)
  wtiPrice: number | null;
  wtiAsOf: string | null;
  setWTI: (price: number | null, asOf: string | null) => void;

  // Forecast cache
  forecastData: Record<string, ForecastPoint[]>; // keyed by region
  setForecastData: (region: string, data: ForecastPoint[]) => void;

  // KPIs
  kpiResults: KPISet[];
  setKpiResults: (results: KPISet[]) => void;

  // Chat
  chatMessages: ChatMessage[];
  addChatMessage: (msg: ChatMessage) => void;
  clearChat: () => void;

  // Manual refresh trigger
  refreshTrigger: number;
  triggerRefresh: () => void;
}

export const useEnergyStore = create<EnergyState>((set) => ({
  activeTab: "production",
  setActiveTab: (tab) => set({ activeTab: tab }),

  selectedYear: new Date().getFullYear(),
  setSelectedYear: (year) => set({ selectedYear: year }),
  selectedRegions: ["U.S."],
  toggleRegion: (region) =>
    set((s) => {
      const has = s.selectedRegions.includes(region);
      return {
        selectedRegions: has
          ? s.selectedRegions.filter((r) => r !== region)
          : [...s.selectedRegions, region],
      };
    }),
  setSelectedRegions: (regions) => set({ selectedRegions: regions }),
  selectedRegion: null,
  setSelectedRegion: (region) => set({ selectedRegion: region }),

  productionData: [],
  setProductionData: (data) => set({ productionData: data }),
  dataLastUpdated: null,
  setDataLastUpdated: (ts) => set({ dataLastUpdated: ts }),
  isLoadingData: false,
  setIsLoadingData: (v) => set({ isLoadingData: v }),
  dataError: null,
  setDataError: (err) => set({ dataError: err }),

  wtiPrice: null,
  wtiAsOf: null,
  setWTI: (price, asOf) => set({ wtiPrice: price, wtiAsOf: asOf }),

  forecastData: {},
  setForecastData: (region, data) =>
    set((s) => ({
      forecastData: { ...s.forecastData, [region]: data },
    })),

  kpiResults: [],
  setKpiResults: (results) => set({ kpiResults: results }),

  chatMessages: [],
  addChatMessage: (msg) =>
    set((s) => ({ chatMessages: [...s.chatMessages, msg] })),
  clearChat: () => set({ chatMessages: [] }),

  refreshTrigger: 0,
  triggerRefresh: () => set((s) => ({ refreshTrigger: s.refreshTrigger + 1 })),
}));
