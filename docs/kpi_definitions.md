# KPI Definitions

Each KPI in the Energy Intelligence System is designed to answer a specific business development question. All KPIs update dynamically based on the **selected forecast year** and can be compared across regions.

---

## 1. Projected Production Estimate

**Business question:** "How much will this region produce in the target year?"

**Definition:** The forecasted annual crude oil production (in thousand barrels) for a given region and year, derived from OLS linear regression on historical EIA data.

**Calculation:**
- For historical years (where EIA data exists): the actual reported annual production value
- For future years (beyond available data): the value predicted by the linear regression model trained on all available historical data up to the selected year
- Formula: `y = mx + b` where `x` is the year, `m` is the slope, and `b` is the intercept from OLS regression

**Data source:** EIA Open Data API — `petroleum/crd/crpdn/data` (crude oil production by state, annual frequency)

**Why it matters:** This is the Tier 1 required KPI. It directly quantifies the production opportunity in a region, enabling side-by-side comparison of where to allocate business development resources.

**Edge cases:**
- If R² < 0.3, the forecast is flagged as unreliable in the UI
- Negative predictions are clamped to zero (production cannot be negative)

---

## 2. Production Growth Rate

**Business question:** "Is production in this region accelerating or slowing down?"

**Definition:** The year-over-year percentage change in production (actual or projected) for a given region.

**Calculation:**
```
growthRate = ((currentYearProduction - previousYearProduction) / previousYearProduction) × 100
```
- `currentYearProduction`: actual or forecasted value for the selected year
- `previousYearProduction`: actual or forecasted value for the year before
- If previous year production is zero, growth rate defaults to 0%

**Displayed as:** Percentage with sign (e.g., +4.52% or -2.31%)

**Why it matters:** A region with high absolute production but declining growth may be less attractive than a smaller but rapidly growing region. Growth rate helps analysts identify momentum.

---

## 3. Production Decline Rate

**Business question:** "Is this basin maturing? How fast is output dropping?"

**Definition:** The percentage change in production over a trailing 3-year window ending at the selected year.

**Calculation:**
```
declineRate = ((yearNProduction - yearN3Production) / yearN3Production) × 100
```
- Uses the trailing 3-year window: `[selectedYear - 3, selectedYear]`
- Pulls actual values where available, otherwise uses forecasted values
- Requires at least 2 data points in the window; otherwise returns 0

**Displayed as:** Percentage — negative values indicate decline, positive values indicate growth over the window.

**Why it matters:** Mature basins with steep decline rates (e.g., Alaska) require higher investment just to maintain output. This KPI flags regions where new wells may not offset natural depletion, helping analysts avoid overcommitting to declining assets.

---

## 4. Revenue Potential

**Business question:** "What is the dollar-value opportunity in this region?"

**Definition:** The estimated revenue from a region's projected production, calculated using a WTI crude oil price assumption.

**Calculation:**
```
revenuePotential = projectedProduction × wtiPrice
```
- `projectedProduction`: the Projected Production Estimate for the selected year (thousand barrels)
- `wtiPrice`: defaults to $75/barrel (configurable)

**Displayed as:** USD value (e.g., $142.5M)

**Why it matters:** Production volume alone doesn't capture economic value. Revenue potential converts barrels into dollars, making it easier for business development teams to prioritize regions by financial opportunity. The $75 WTI assumption is conservative and reflects 2024 average pricing.

**Limitations:** This is a simplified estimate. It does not account for:
- Regional price differentials (e.g., WCS discount for heavy crude)
- Operating costs or royalties
- Natural gas liquids revenue
- Commodity price volatility

---

## 5. Consistency Score (Planned — Tier 2)

**Business question:** "How reliably does this region produce across years?"

**Definition:** A measure of production volatility — how much annual output fluctuates around the trend line.

**Planned calculation:**
```
consistencyScore = 1 - (standardDeviation(residuals) / meanProduction)
```
- `residuals`: difference between actual production and the regression trend line for each year
- `meanProduction`: average annual production across all available years
- Score ranges from 0 (highly volatile) to 1 (very consistent)

**Why it matters:** Two regions may have the same projected production, but if one is highly volatile (boom-bust cycles) and the other is steady, the steady producer is lower risk. This KPI helps risk-averse analysts weight their regional comparisons.

**Status:** Planned for implementation. The underlying data (regression residuals, standard error) is already computed by the forecasting engine. Surfacing it as a named KPI in the UI is a Tier 2 stretch goal.

---

## KPI Summary Table

| KPI | Unit | Update Trigger | Tier |
|-----|------|---------------|------|
| Projected Production Estimate | thousand barrels | Year selector or region change | Tier 1 (required) |
| Production Growth Rate | % YoY | Year selector or region change | Tier 2 |
| Production Decline Rate | % (3yr trailing) | Year selector or region change | Tier 2 |
| Revenue Potential | USD | Year selector, region, or WTI price change | Tier 2 |
| Consistency Score | 0–1 score | Region change | Tier 2 (planned) |
