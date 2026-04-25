# Planning Document

> Complete this document **before writing any code**. This is part of the evaluation.
> Your intent here will be compared against what you actually built in `docs/architecture.md`.

---

## Tech Stack

**Framework / Language:** Next.js 16 + TypeScript

> **Why this stack?**
> - **Next.js** provides server-side API routes for proxying the EIA API key and AI provider keys — secrets never reach the client. File-based routing and React Server Components reduce boilerplate.
> - **TypeScript** catches data-shape bugs at compile time. When wrangling time-series data from external APIs with inconsistent field names (`area-name` vs `areaName`), type safety prevents silent runtime errors.
> - **Build confidence:** This stack mirrors a prior production project (RED CDF EnergyIQ), reducing ramp-up time inside a 5-day window.

**Key Libraries:**

| Library | Version | Purpose | Why this over alternatives |
|---------|---------|---------|---------------------------|
| **Tailwind CSS v4** | 4.x | Utility-first styling | Fast iteration; no CSS files to manage; consistent dark theme via CSS variables |
| **Recharts** | 3.8 | Charts (area, line, bar, composed) | React-native API; composable; supports mixed chart types for forecast visualization |
| **React-Leaflet + Leaflet** | 5.0 / 1.9 | Interactive choropleth map | Free, open-source; GeoJSON support; dynamic import avoids SSR issues |
| **Zustand** | 5.x | Global state management | 1KB, no boilerplate; shared year selector and data cache across all 5 tabs |
| **simple-statistics** | latest | OLS linear regression, R², std deviation | Lightweight (~8KB); no TensorFlow/scikit overhead; runs client-side in <50ms |
| **Lucide React** | latest | SVG icon system | Tree-shakable; consistent stroke style; replaces emoji icons for professional UI |

**AI Provider — Groq / Gemini / Cohere fallback chain:**

> **Why a fallback chain?** Free-tier AI APIs rate-limit aggressively. A single provider would cause the AI Research tab to fail during a demo if the quota is hit. The chain tries Groq first (fastest inference via LLaMA 3.3 70B), falls back to Google Gemini 2.0 Flash, then Cohere Command-R+. Implemented as a single `callAI()` utility in `lib/ai/fallback-chain.ts` — every AI feature gets resilience for free.

---

## Data Sources

| Source | API Endpoint | What We Use | Why |
|--------|-------------|-------------|-----|
| **EIA Open Data API** | `api.eia.gov/v2/petroleum/crd/crpdn/data` | Annual crude oil production by state (2000–present) | Free, authoritative, covers all 50 states, consistent annual time series ideal for regression |
| **EIA Natural Gas** | `api.eia.gov/v2/natural-gas/prod/sum/data` | Annual gas production by state (planned) | Same API, complements crude data for full energy picture |
| **WTI Price Assumption** | Static default ($75/bbl) | Revenue potential KPI calculation | Conservative 2024 average; will be replaced with EIA spot price API if time allows |

**Why EIA over state-level sources?**
- Single API for all states (vs. scraping Texas RRC, NDIC, COGCC separately)
- Consistent data format and naming conventions
- Free API key, no rate limits on reasonable usage
- Annual frequency aligns naturally with the year selector forecasting requirement

---

## The 5 Tabs

### Tab 1 — Production Overview

**Purpose:** Give the analyst a real-time picture of U.S. oil & gas production by region.

**Key elements:**
- Stacked area chart — annual crude oil production across top 6 producing states
- Region filter chips (Texas, New Mexico, North Dakota, Alaska, Colorado, Oklahoma)
- Summary cards: total production, top-producing state, YoY change
- Data provenance badge with source name and last-refreshed timestamp

**Data source:** EIA Open Data API — `petroleum/crd/crpdn/data` (crude oil, annual)

---

### Tab 2 — Data Explorer (Forecasting Engine)

**Purpose:** Interactive year-based forecasting — the core Tier 1 requirement.

**Key elements:**
- **Global year selector** (2010–2035) in header — drives the entire system
- Composed chart with two visual zones:
  - **Solid green line** — historical actuals up to selected year
  - **Dashed blue line + gradient confidence band** — forecasted values beyond selected year
- Region dropdown to forecast per-state
- Methodology badges: "Linear Regression", R² value, slope direction (Growing/Declining)
- Weak fit warning when R² < 0.3
- Exportable forecast data table

---

### Tab 3 — KPI Dashboard

**Purpose:** Surface the metrics that answer "Is this region worth pursuing?"

**KPIs (all update dynamically with the year selector):**

| KPI | Definition | Business Question |
|-----|-----------|-------------------|
| **Projected Production Estimate** | Forecasted annual barrels by region + year | "How much will this region produce?" |
| **Production Growth Rate** | YoY % change (actual or forecasted) | "Is production accelerating or slowing?" |
| **Revenue Potential** | Projected production x $75 WTI | "What's the dollar opportunity?" |
| **Production Decline Rate** | 3-year trailing trend percentage | "Is this basin maturing?" |

**Layout:**
- 4 glassmorphism KPI cards with color-coded glow borders and Lucide icons
- Horizontal bar chart comparing projected production across 6 regions
- Full comparison table: all KPIs side-by-side sorted by production

See `docs/kpi_definitions.md` for full calculation logic and edge cases.

---

### Tab 4 — Map View (Geographic)

**Purpose:** Visual geographic comparison — find high-potential regions at a glance.

**Key elements:**
- Region ranking grid with production bars and intensity scaling
- Sidebar with numbered rankings, growth rate trend arrows
- Year selector synced — data updates to show forecasted values for future years
- React-Leaflet choropleth planned for Phase 2

**Data:** State-level EIA production aggregated by the KPI engine.

---

### Tab 5 — AI Research Assistant

**Purpose:** Conversational AI that answers analyst questions grounded in live data (Tier 1 AI requirement).

**Key elements:**
- Clean "Research Lab" workspace with centered greeting
- Suggested prompt cards organized by category (Compare, Analyze, Research, Investigate, Rank)
- Chat interface with distinct user/assistant message styling
- Data-backed response indicator on AI messages
- System prompt includes context about U.S. oil & gas analysis, regional comparisons, and investment evaluation

**AI fallback chain:** Groq → Gemini → Cohere (all free tier)

---

## Cross-Tab Data Flows

```
                    ┌─────────────────────────┐
                    │     Zustand Store        │
                    │                          │
                    │  selectedYear ───────────┼──→ All 5 tabs
                    │  productionData[] ───────┼──→ Tabs 1, 2, 3, 4
                    │  dataError ──────────────┼──→ All tabs (error state)
                    │  chatMessages[] ─────────┼──→ Tab 5
                    └──────────┬──────────────┘
                               │
          ┌────────────────────┼────────────────────┐
          ▼                    ▼                     ▼
   /api/market          useForecast()          /api/chat
   (EIA proxy)          useKPIs()              (AI proxy)
          │                    │                     │
          ▼                    ▼                     ▼
  EIA Open Data API    simple-statistics     Groq → Gemini → Cohere
```

**Concrete data flow examples:**

1. **Year selector → Forecast → KPI → Map:** User drags year slider to 2030. The `useForecast` hook re-runs OLS regression with training data up to 2030 and generates predictions through 2035. The `useKPIs` hook reads these forecast points and recomputes projected production, growth rate, decline rate, and revenue. The Map tab re-ranks regions by the new projected production values.

2. **EIA fetch → Production chart + KPI cards:** On app load, `useEIAData` fetches `/api/market?product=crude`. The API route proxies the request to EIA with the server-side API key. Normalized data is stored in Zustand's `productionData[]`. The Production tab groups this by year/region for its area chart. The KPI tab feeds the same raw data through `aggregateToAnnual()` → `generateForecast()` → `computeKPIs()`.

---

## Forecasting Methodology

**Approach:** Ordinary Least Squares (OLS) linear regression on annual EIA production data.

**Why linear regression?**
- **Explainable** — the problem statement explicitly values "clearly documented methodology" over sophistication. "A well-reasoned linear trend beats an unexplained black box."
- **Deterministic** — same inputs always produce same outputs (reproducible for judges)
- **Fast** — runs client-side via `simple-statistics` in <50ms per region
- **Sufficient** — for established basins with 20+ years of data, linear trends capture the dominant production trajectory over 3–5 year forecast horizons

**Implementation (in `lib/forecasting/linear-regression.ts`):**

1. **Input:** Annual production values (thousand barrels) for a given state from EIA
2. **Preprocessing:** `aggregateToAnnual()` sums monthly values to yearly totals; `interpolateMissing()` fills gaps via linear interpolation
3. **Training window:** All historical data from 2000 up to the selected year
4. **Model:** `y = slope * x + intercept` where x = year, y = production — computed by `simple-statistics.linearRegression()`
5. **Goodness of fit:** R² value from `simple-statistics.rSquared()` — displayed on the chart as a badge
6. **Forecast:** Extend the regression line from selected year through 2035
7. **Confidence band:** ±1 standard error of the estimate, widening by `sqrt(1 + yearsOut * 0.3)` per year beyond the training window
8. **Bridge point:** The last actual data point also gets a forecast value so the historical and forecast lines connect seamlessly

**Edge cases handled:**
- R² < 0.3 → UI shows amber warning: "Weak trend — forecast unreliable for this region"
- Negative predictions clamped to 0 (production cannot be negative)
- Fewer than 2 data points → returns zero regression (no crash)
- Slope sign feeds into KPI decline rate calculation

---

## Phase Breakdown (5 Days)

| Phase | Day(s) | Goals | Status |
|-------|--------|-------|--------|
| **1 — Foundation + Core Build** | Day 1 (Apr 22) | Next.js scaffold, Zustand store, EIA API route + client, forecasting engine (OLS regression, preprocessor, confidence bands), KPI calculation engine, all tab components with Recharts charts, dark UI, error handling with DataError component | **DONE** |
| **2 — Live Data + AI** | Day 2 (Apr 23) | Wire EIA + FRED keys, full live data flow end-to-end. Built Groq → Gemini → Cohere fallback chain. Tested all tabs against real production data. Fixed `area-name` normalization and StrictMode double-fetch bug. | **DONE** |
| **3 — Map + Tier 2** | Day 3 (Apr 24) | React-Leaflet map across 15 states with click-to-filter. Well Economics calculator (Arps + NPV + IRR + payback) with regional type-curve defaults pre-filled from map. Consistency Score KPI. DataVerification panel showing raw EIA → regression → forecast trace. | **DONE** |
| **4 — Docs + Polish** | Day 4 (Apr 25) | architecture.md, kpi_definitions.md, reflection.md, walkthrough.md written. Live FRED WTI feed wired into Revenue KPI. Few-shot examples added to AI system prompt to make filter-action emission reliable. | **DONE** |
| **5 — Ship** | Day 5 (Apr 26) | EIA units bug fix (×1000 to convert MBBL → bbl). Map overlay toggle (4 metrics). Relative Performance Index KPI. Refresh button + cached JSON fallback. Stub-file cleanup. Repo restructure. README rewrite. Final Vercel deploy. Walkthrough video. | **DONE** |

---

## Cut List (If Time Is Short)

**Cut first (nice-to-haves):**
1. Sensitivity analysis heatmap — complex UI, low ROI vs. time
2. Excel export with formulas — CSV export is sufficient fallback
3. Live data refresh button — static fetch on page mount is adequate

**Cut middle:**
4. ~~Consistency Score KPI~~ — **shipped** (CV-based 0–100, in KPI Dashboard)
5. Basin-level GeoJSON boundaries — state-level markers + overlay toggle are informative enough
6. ~~AI context injection from store~~ — **shipped** (KPIs, production summary, WTI, region all injected per message)

**Cut last (protect these at all costs):**
7. KPI Dashboard with 4 KPIs — core differentiator, all Tier 2 custom KPIs
8. AI Research Assistant chat — Tier 1 requirement
9. Year selector + forecast line with R² — Tier 1 requirement
10. Production Overview with real EIA data — Tier 1 requirement

---

## Open Questions / Risks

| Risk | Mitigation |
|------|-----------|
| EIA API rate limits or downtime | Cache responses in Zustand; fallback to bundled static JSON in `data/` |
| Groq free tier rate limits during demo | Fallback chain to Gemini then Cohere; pre-generate common responses |
| React-Leaflet SSR issues in Next.js 16 | Dynamic import with `ssr: false`; known pattern from prior project |
| Linear regression too simplistic for volatile basins | Show R² prominently; add warning badge for weak fits; judges value explainability |
| 5-day timeline too tight for all Tier 2 goals | Phase plan front-loads Tier 1; cut list is pre-prioritized |
| Large EIA dataset slowing client | Server-side aggregation in API route; only send annual summaries |
| Empty `.env.local` on first clone | DataError component shows step-by-step fix instructions in the UI |
