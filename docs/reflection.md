# Reflection

## What I Built

A 5-tab Energy Intelligence dashboard for U.S. crude oil business development:

1. **Production Overview** — stacked area chart of EIA crude production across the top producing states with summary cards and data provenance.
2. **Forecasting (Data Explorer)** — global year selector (2010–2035) drives an OLS linear regression forecast with R² badge, confidence band, and a weak-fit warning when R² < 0.3. Historical line connects seamlessly to the dashed forecast line.
3. **KPI Dashboard** — four dynamic KPIs (Projected Production, YoY Growth Rate, Revenue Potential, 3yr Decline Rate) updating off the year selector and selected region, plus a comparison bar chart and full table.
4. **Map View** — interactive React-Leaflet map across 15 states. Clicking a state writes `selectedRegion` into Zustand and filters the KPI and Forecasting tabs. Map click also pre-fills the Well Economics calculator with regionally appropriate defaults.
5. **AI Research Assistant** — chat with a Groq → Gemini → Cohere fallback chain. Every prompt is augmented server-side with the current KPIs, forecast outputs, selected region, and underlying production series, so answers are grounded in the live dashboard state.

**Bonus:** A Well Economics Calculator with Arps exponential decline (`q(t) = IP·e^(-Di·t)`), EUR, NPV at 10%, IRR via Newton-Raphson, and payback. Plus a data verification panel that shows the raw EIA series alongside the regression so judges can audit any forecast.

What works: live EIA data on every state, deterministic forecasts, all five KPIs (including Consistency Score), AI fallback chain with automatic UI filtering actions, cross-tab map filtering, well economics math validated against published Permian/Bakken/Eagle Ford type curves.

What's not in scope: basin-level GeoJSON boundaries, sensitivity heatmap, Excel export with formulas.

## What I'd Do Differently

- **Layered forecasts.** OLS is the right default for explainability, but I'd add an optional ARIMA or Holt-Winters track for basins where R² is weak (e.g., Alaska's recovery curve). Show both, let the user pick.
- **Real WTI feed.** Revenue potential currently uses a static $75 default. A live FRED `DCOILWTICO` pull is one API route away and would make the revenue KPI move with the market.
- **Cache layer.** EIA responses are deterministic by year — caching with `revalidate` or Vercel Runtime Cache would cut cold-start latency and stay well under the EIA rate limits.
- **Per-region type curves backed by data.** The Well Economics defaults are reasonable but hand-tuned. I'd back them with a small JSON dataset derived from public state agency filings (RRC, NDIC) instead of constants.
- **Tests for the financial math.** IRR/NPV/EUR have known closed-form sanity checks (e.g., NPV at IRR ≈ 0). A small Vitest suite would catch regressions on any future refactor.

## AI Tools Used

- **Claude Code (Sonnet/Opus)** — primary collaborator. Scaffolded the OLS forecasting engine, Arps decline curve, Newton-Raphson IRR solver, and the three-provider AI fallback chain. Debugged a React StrictMode infinite-loading bug in `useEIAData` and a TypeScript type-narrowing issue in the geographic route facets. Drove the amber/slate UI overhaul and the data verification panel.
- **Groq, Google Gemini, Cohere** — runtime AI providers powering the in-app Research Assistant via the fallback chain. Groq (LLaMA 3.3 70B) handles the bulk of inference; Gemini 2.0 Flash and Cohere Command-R+ are failover.

The biggest force multiplier was using Claude to keep the financial math honest — having a second pair of eyes on IRR sign conventions and decline-rate units saved several silent-error classes that would have been very hard to catch from the UI alone.
