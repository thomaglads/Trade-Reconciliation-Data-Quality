# Architecture Overview

This document describes how the Energy Intelligence System was implemented, the rationale for each technology choice, and the methodology behind the financial and production models.

---

## 1. Tech Stack & Why

| Layer | Choice | Rationale |
|-------|--------|-----------|
| Framework | **Next.js 16** | Server-side API proxy routes hide third-party API keys (EIA, FRED, AI providers) from the browser. Client components render KPI calculations and charts instantly without a server round-trip. |
| Language | **TypeScript** | Static typing is non-negotiable for financial math — IRR, NPV, and decline-curve calculations must be type-safe to avoid silent unit/sign errors. |
| State | **Zustand** | Lightweight cross-tab state. A click on the map writes `selectedRegion` to a shared store, and the Forecasting and KPI tabs read from it without prop drilling or context boilerplate. |
| Charts | **Recharts** | Composable React-native charts. Production trends, decline curves, and confidence bands are all built from the same primitive chart components. |
| Map | **React-Leaflet** | Free, open-source interactive map (no Mapbox token required). State-level choropleth + click-to-select integrates cleanly with Zustand. |
| Statistics | **simple-statistics** | OLS linear regression with R² and standard error in a single dependency. No need to ship a full ML runtime for trend extrapolation. |
| AI | **Groq → Gemini → Cohere** | Three-provider fallback chain. If Groq rate-limits or errors, the request transparently retries against Gemini, then Cohere. Reliability over single-vendor lock-in. |

---

## 2. Forecasting Methodology

**Algorithm:** Ordinary Least Squares (OLS) Linear Regression via `simple-statistics`.

**Why OLS:**
- **Explainable** — the slope and intercept are directly inspectable; no black-box model.
- **Auditable** — every forecast can be reproduced by hand from the published EIA data.
- **Appropriate** — annual state-level production exhibits dominant linear trends over 5–15 year horizons; non-linear models would overfit on ~30 annual observations.
- **R² as confidence** — surfaced in the UI so users know when the trend is weak.

**Formula:**
```
y = m·x + b
```
fitted on annual EIA crude oil production by state, where `x` is the year and `y` is production in thousand barrels.

**Confidence bands:** ±1 standard error of the estimate, rendered as a shaded ribbon around the forecast line.

**Limitations:**
- Assumes trend continuity. The model does not capture cyclical commodity dynamics, geopolitical shocks (OPEC, sanctions), regulatory changes, or technology breakthroughs (e.g., shale unlock).
- A region recovering from a one-time disruption will be under-forecasted; a region riding a temporary boom will be over-forecasted.
- Forecasts beyond ~5 years should be treated as directional, not predictive.

---

## 3. Well Economics Model

**Decline Curve:** Arps Exponential Decline — the industry-standard parametric model for unconventional well production.

**Production formula:**
```
q(t) = IP · e^(-Di · t)
```
where `IP` is initial production rate (bbl/day), `Di` is the nominal annual decline rate, and `t` is time in years.

**EUR (Estimated Ultimate Recovery):**
```
EUR = IP / Di
```
expressed in cumulative barrels over the well's economic life.

**NPV (Net Present Value):**
- Discount rate: **10%** — the standard institutional hurdle rate for upstream oil & gas projects.
- Cash flows are net of D&C capex (drilling & completion, paid at t=0) and monthly LOE opex (lease operating expense).
- Revenue uses the user-supplied WTI assumption × monthly production.

**IRR (Internal Rate of Return):**
- Solved via **Newton-Raphson** iteration with an annual mid-year convention (cash flows assumed to occur mid-period).
- Bounded search to handle non-converging edge cases (e.g., negative-NPV-at-zero scenarios).

**Cost structure:**
- **D&C capex** — single upfront cost at well spud.
- **Monthly LOE opex** — variable operating expense, modeled as a constant $/month over the well's life.

---

## 4. Data Sources

| Source | Endpoint / Series | Use |
|--------|-------------------|-----|
| **EIA Open Data API** | `petroleum/crd/crpdn` | Annual crude oil production by state — the basis for all forecasts. |
| **FRED API** | `DCOILWTICO`, `DGS10` | Daily WTI spot price and 10-year Treasury rate. Used in revenue calculations and as a discount-rate sanity check. |

**Why EIA:** It is the official US government source for energy statistics. It is the same dataset institutional investors, banks, and major operators reference. Choosing EIA over scraped or aggregated alternatives makes every number in the dashboard traceable to a public, audited source.

---

## 5. AI Architecture

**Three-provider fallback chain:** Groq → Gemini → Cohere.

The chat assistant tries Groq first (fastest inference). On failure (rate limit, 5xx, network), it transparently retries against Gemini, then Cohere. The user sees one continuous chat experience; the provider routing is invisible.

**Context injection:** Every user message is augmented server-side with a structured context block containing:
- Current KPI values (projected production, growth rate, revenue potential, decline rate)
- Active forecast year and selected region
- The underlying historical EIA production series for that region
- The active forecast slope, intercept, and R²

This means the AI is always grounded in the live state of the dashboard — answers reference what the user is actually looking at, not generic energy knowledge.

**Data-backed vs. inference labeling:** Responses distinguish between:
- **Data-backed** claims — anything traceable to the injected context (EIA production, computed KPIs, forecast outputs).
- **Inference** — qualitative interpretation, comparisons to broader market context, or forward-looking commentary not in the dataset.

This boundary is enforced via system prompt and surfaced visually so users know which parts of an answer are auditable.

---

## 6. Cross-Tab Data Flow

State flows through Zustand stores. The four key flows:

1. **Map click → KPI filter.** Clicking a state on the map writes `selectedRegion` to the region store. The KPI tab subscribes and immediately recomputes all four KPIs for the new region.

2. **Map click → Forecasting tab filter.** The same `selectedRegion` write also drives the Forecasting tab. Switching tabs preserves selection — no re-clicking required.

3. **Map click → Well Economics defaults pre-fill.** When a region is selected, the Well Economics calculator pre-populates IP, Di, capex, and opex defaults to regionally appropriate values (e.g., Permian vs. Bakken vs. Eagle Ford have different typical type curves).

4. **All stores → AI context on every message.** Every chat message reads from the region store, forecast store, and well-economics store and injects the current values into the prompt. The AI never has to ask "which region?" — it already knows.

This shared-store architecture means the dashboard behaves as a single coherent application: one selection updates every view, and the AI sees the same state the user sees.
