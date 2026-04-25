"use client";

import { useCallback, useEffect } from "react";
import { useEnergyStore } from "@/stores/useEnergyStore";
import type { ProductionDataPoint } from "@/types";
import fallbackData from "@/data/fallback-production.json";

// Module-level guard so multiple components mounting useEIAData in parallel
// (and StrictMode's double-invoke in dev) don't fire duplicate fetches.
let fetchInFlight = false;

interface FallbackShape {
  meta?: {
    source?: string;
    note?: string;
    fetchedAt?: string;
  };
  data?: ProductionDataPoint[];
}

const FALLBACK = fallbackData as FallbackShape;

export function useEIAData() {
  const productionData = useEnergyStore((s) => s.productionData);
  const setProductionData = useEnergyStore((s) => s.setProductionData);
  const dataLastUpdated = useEnergyStore((s) => s.dataLastUpdated);
  const setDataLastUpdated = useEnergyStore((s) => s.setDataLastUpdated);
  const isLoadingData = useEnergyStore((s) => s.isLoadingData);
  const setIsLoadingData = useEnergyStore((s) => s.setIsLoadingData);
  const dataError = useEnergyStore((s) => s.dataError);
  const setDataError = useEnergyStore((s) => s.setDataError);
  const setWTI = useEnergyStore((s) => s.setWTI);
  const isStaleFallback = useEnergyStore((s) => s.isStaleFallback);
  const setIsStaleFallback = useEnergyStore((s) => s.setIsStaleFallback);

  const fetchData = useCallback(
    async (force = false) => {
      if (fetchInFlight) return;
      if (!force && productionData.length > 0) return;
      fetchInFlight = true;

      setIsLoadingData(true);
      setDataError(null);
      try {
        const res = await fetch("/api/market?product=crude", {
          cache: force ? "no-store" : "default",
        });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || `API returned ${res.status}`);
        }
        const json = await res.json();
        if (json.data && Array.isArray(json.data) && json.data.length > 0) {
          setProductionData(json.data);
          setDataLastUpdated(
            json.meta?.fetchedAt ?? new Date().toISOString()
          );
          setIsStaleFallback(false);
          if (json.meta?.wtiPrice != null) {
            setWTI(json.meta.wtiPrice, json.meta.wtiAsOf ?? null);
          }
        } else {
          throw new Error("Empty response from EIA");
        }
      } catch (err) {
        console.error("Failed to fetch EIA data:", err);
        // Graceful degradation: fall back to bundled cached data so the
        // dashboard remains functional even when EIA is down.
        if (FALLBACK.data && FALLBACK.data.length > 0) {
          setProductionData(FALLBACK.data);
          setDataLastUpdated(
            FALLBACK.meta?.fetchedAt ?? "2024-12-31T00:00:00Z"
          );
          setIsStaleFallback(true);
          setDataError(null);
        } else {
          setDataError(
            err instanceof Error ? err.message : "Unknown error fetching data"
          );
        }
      } finally {
        setIsLoadingData(false);
        fetchInFlight = false;
      }
    },
    [
      productionData.length,
      setProductionData,
      setDataLastUpdated,
      setIsLoadingData,
      setDataError,
      setWTI,
      setIsStaleFallback,
    ]
  );

  useEffect(() => {
    if (productionData.length === 0) fetchData(false);
  }, [productionData.length, fetchData]);

  return {
    productionData,
    isLoadingData,
    dataError,
    dataLastUpdated,
    isStaleFallback,
    refresh: () => fetchData(true),
  };
}
