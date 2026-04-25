"use client";

import { useEffect } from "react";
import { useEnergyStore } from "@/stores/useEnergyStore";

// Module-level guard so multiple components mounting useEIAData in parallel
// (and StrictMode's double-invoke in dev) don't fire duplicate fetches.
// Reset on error so user can retry; never reset on success (data is cached in
// the Zustand store).
let fetchInFlight = false;

export function useEIAData() {
  const productionData = useEnergyStore((s) => s.productionData);
  const setProductionData = useEnergyStore((s) => s.setProductionData);
  const setDataLastUpdated = useEnergyStore((s) => s.setDataLastUpdated);
  const isLoadingData = useEnergyStore((s) => s.isLoadingData);
  const setIsLoadingData = useEnergyStore((s) => s.setIsLoadingData);
  const dataError = useEnergyStore((s) => s.dataError);
  const setDataError = useEnergyStore((s) => s.setDataError);
  const setWTI = useEnergyStore((s) => s.setWTI);
  const refreshTrigger = useEnergyStore((s) => s.refreshTrigger);

  useEffect(() => {
    if (productionData.length > 0 || fetchInFlight) return;
    fetchInFlight = true;

    (async () => {
      setIsLoadingData(true);
      setDataError(null);
      try {
        const res = await fetch("/api/market?product=crude");
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || `API returned ${res.status}`);
        }
        const json = await res.json();
        if (json.data) {
          setProductionData(json.data);
          setDataLastUpdated(
            json.meta?.fetchedAt ?? new Date().toISOString()
          );
          if (json.meta?.wtiPrice != null) {
            setWTI(json.meta.wtiPrice, json.meta.wtiAsOf ?? null);
          }
        }
      } catch (err) {
        console.error("Failed to fetch EIA data:", err);
        setDataError(
          err instanceof Error ? err.message : "Unknown error fetching data"
        );
        fetchInFlight = false;
      } finally {
        setIsLoadingData(false);
        fetchInFlight = false;
      }
    })();
  }, [
    productionData.length,
    refreshTrigger,
    setProductionData,
    setDataLastUpdated,
    setIsLoadingData,
    setDataError,
    setWTI,
  ]);

  return { productionData, isLoadingData, dataError };
}
