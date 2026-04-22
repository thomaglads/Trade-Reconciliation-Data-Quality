"use client";

import { useEffect, useRef } from "react";
import { useEnergyStore } from "@/stores/useEnergyStore";

export function useEIAData() {
  const productionData = useEnergyStore((s) => s.productionData);
  const setProductionData = useEnergyStore((s) => s.setProductionData);
  const setDataLastUpdated = useEnergyStore((s) => s.setDataLastUpdated);
  const isLoadingData = useEnergyStore((s) => s.isLoadingData);
  const setIsLoadingData = useEnergyStore((s) => s.setIsLoadingData);
  const dataError = useEnergyStore((s) => s.dataError);
  const setDataError = useEnergyStore((s) => s.setDataError);

  // Prevent re-fetching after a failure — only try once
  const hasFetched = useRef(false);

  useEffect(() => {
    if (productionData.length > 0 || isLoadingData || hasFetched.current) return;
    hasFetched.current = true;

    let cancelled = false;

    async function fetchData() {
      setIsLoadingData(true);
      setDataError(null);
      try {
        const res = await fetch("/api/market?product=crude");
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(
            body.error || `API returned ${res.status}`
          );
        }
        const json = await res.json();

        if (!cancelled && json.data) {
          setProductionData(json.data);
          setDataLastUpdated(json.meta?.fetchedAt ?? new Date().toISOString());
        }
      } catch (err) {
        console.error("Failed to fetch EIA data:", err);
        if (!cancelled) {
          setDataError(
            err instanceof Error ? err.message : "Unknown error fetching data"
          );
        }
      } finally {
        if (!cancelled) setIsLoadingData(false);
      }
    }

    fetchData();
    return () => {
      cancelled = true;
    };
  }, [productionData.length, isLoadingData, setProductionData, setDataLastUpdated, setIsLoadingData, setDataError]);

  return { productionData, isLoadingData, dataError };
}
