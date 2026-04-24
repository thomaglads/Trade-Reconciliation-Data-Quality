# KPI Definitions

Each KPI in the Energy Intelligence System answers a specific business development question. All KPIs update dynamically based on the selected forecast year and region.

---

## 1. Projected Production Estimate

**Definition:** The forecasted annual crude oil production (thousand barrels) for a given region and year. For historical years it returns the actual EIA-reported value; for years beyond the available data it returns the OLS regression prediction.

**Formula:**
```
y = m·x + b
```
fitted via OLS linear regression on the historical EIA production series for the region. `x` is the year, `m` is the slope, `b` is the intercept.

**Data source:** EIA Open Data API — `petroleum/crd/crpdn` (crude oil production by state, annual frequency).

**Business use:** This is the headline KPI. It directly quantifies the production opportunity in a region and enables side-by-side regional comparison for capital allocation. It is the same EIA series institutional investors and operators reference, so any number in the dashboard is traceable to a public source.

---

## 2. Production Growth Rate

**Definition:** Year-over-year percentage change in production (actual or projected) for the selected region and year.

**Formula:**
```
growthRate = (yearN − yearN-1) / yearN-1 × 100
```
where each term is the actual value when available, otherwise the regression-projected value.

**Data source:** Derived from the Projected Production Estimate (EIA via OLS regression).

**Business use:** Distinguishes high-volume but stagnant regions from smaller, accelerating ones. A region with declining YoY growth may be less attractive even if its absolute production is high — growth rate is the momentum signal that pure production volume hides.

---

## 3. Revenue Potential

**Definition:** Estimated dollar revenue from a region's projected production at a given WTI crude price.

**Formula:**
```
revenuePotential = projectedProduction × wtiPrice
```
- `projectedProduction` is the Projected Production Estimate for the selected year (thousand barrels).
- `wtiPrice` is the live WTI spot price from FRED (`DCOILWTICO`), with a configurable override.

**Data source:** EIA production × FRED WTI price.

**Business use:** Converts barrels into dollars so business development teams can prioritize regions by financial opportunity, not just volume. A small region at a high price point can outweigh a larger region at depressed prices. Note that this is a top-line revenue estimate — it does not account for regional basis differentials, royalties, or operating costs.

---

## 4. Decline Rate

**Definition:** The trailing 3-year average annual rate of production change for the selected region, ending at the selected year.

**Formula:**
```
declineRate = mean( YoY% for [year-2, year-1, year] )
```
where each YoY% is computed from the EIA production series (actual values where available, projected otherwise). Negative values indicate decline; positive values indicate growth over the window.

**Data source:** Derived from the EIA production series.

**Business use:** Flags maturing basins where new investment is required just to maintain output. Mature regions with steep decline rates (e.g., Alaska) need a higher drilling cadence to offset natural depletion. Pairing decline rate with projected production tells an analyst whether the headline volume is sustainable or eroding.

---

## KPI Summary

| KPI | Unit | Update Trigger |
|-----|------|----------------|
| Projected Production Estimate | thousand barrels | Year or region change |
| Production Growth Rate | % YoY | Year or region change |
| Revenue Potential | USD | Year, region, or WTI change |
| Decline Rate | % (3yr trailing avg) | Year or region change |
