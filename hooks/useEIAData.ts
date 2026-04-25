"use client";

import { useEffect, useRef } from "react";
import { useEnergyStore } from "@/stores/useEnergyStore";

// Module-level flag to prevent duplicate fetches from StrictMode double-invoke.
// Lives outside React so it persists across re-renders.
let moduleFetchInFlight = false;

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

  // Per-component ref: prevents this specific instance from re-fetching while in-flight.
  // Unlike module-level flag, each component gets its own ref.
  const selfInFlightRef = useRef(false);

  useEffect(() => {
    // Already have data or already fetching — skip
    if (productionData.length > 0) return;
    if (selfInFlightRef.current) return;

    selfInFlightRef.current = true;
    moduleFetchInFlight = true;

    let cancelled = false;

    (async () => {
      setIsLoadingData(true);
      setDataError(null);

      try {
        const res = await fetch("/api/market?product=crude");

        if (cancelled) return;

        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || `API returned ${res.status}`);
        }

        const json = await res.json();

        if (cancelled) return;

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
        if (cancelled) return;
        console.error("Failed to fetch EIA data:", err);
        setDataError(
          err instanceof Error ? err.message : "Unknown error fetching data"
        );
      } finally {
        if (!cancelled) {
          setIsLoadingData(false);
        }
        selfInFlightRef.current = false;
        moduleFetchInFlight = false;
      }
    })();

    return () => {
      cancelled = true;
      selfInFlightRef.current = false;
    };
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