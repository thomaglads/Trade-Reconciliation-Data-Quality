# Energy Intelligence System

**CDF Energy AI Hackathon — U.S. Oil & Gas Production Analysis**

A decision-support tool for business development analysts: forecasts regional crude oil production, surfaces investment KPIs, and grounds an AI research assistant in live EIA data.

---

## 🚀 Live Submission

| | |
|---|---|
| **Live URL** | https://energy-intelligence-system-thomaglads.this-thoma.workers.dev |
| **Walkthrough Video (5 min)** | See [`docs/walkthrough.md`](docs/walkthrough.md) |
| **Documentation** | [Architecture](docs/architecture.md) · [KPI Definitions](docs/kpi_definitions.md) · [Reflection](docs/reflection.md) · [Planning](planning/PLANNING.md) |

---

## What's in the box

Six tabs, one shared state store, every number traceable to a public API:

1. **Production Overview** — stacked area chart of EIA crude production across 15 states, with refresh button + cached fallback for graceful degradation.
2. **KPI Dashboard** — 5 dynamic KPIs (Projected Production, Growth Rate, Revenue Potential, Decline Rate, Consistency Score) plus Relative Performance Index, plus a `DataVerification` panel showing raw EIA → regression → forecast for every region.
3. **Map View** — interactive React-Leaflet map with 4 toggleable overlays (production / growth / decline / consistency). Clicking a state filters the KPI and Forecasting tabs and pre-fills the Well Economics calculator with regionally appropriate type-curve defaults.
4. **Well Economics** — Arps exponential decline, EUR, NPV @ 10%, IRR via Newton-Raphson, payback. Client-side, instant updates.
5. **AI Research Assistant** — Groq → Gemini → Cohere fallback chain. Every prompt is augmented server-side with the live KPIs, production summary, WTI price, and active region. Outputs are flagged data-backed vs inference. The agent emits filter actions parseable by the UI (`[ACTION:FILTER_REGION:Texas]`).
6. **Data Explorer / Forecasting Engine** — global year selector (2010–2035) drives an OLS linear regression with R², slope, and ±1σ confidence band. Weak-fit warning when R² < 0.3.

---

## Tech Stack & Why

| Layer | Choice | Rationale |
|---|---|---|
| Framework | Next.js 16 (App Router) | Server-side API proxies hide all keys (EIA, FRED, AI providers) from the browser |
| Language | TypeScript | Type-safe financial math — IRR/NPV/EUR units cannot silently flip sign |
| State | Zustand | Single shared store for cross-tab data flow (map click → KPI + Forecasting + Economics filters) |
| Charts | Recharts | Composable React-native charts; same primitives drive every visualization |
| Map | React-Leaflet | Free, no API token, GeoJSON-ready |
| Stats | simple-statistics | OLS regression + R² + std error in ~8 KB |
| AI | Groq · Gemini · Cohere fallback | Free-tier reliability — if one rate-limits the chat keeps working |

Full rationale: [`docs/architecture.md`](docs/architecture.md).

---

## Data Sources

| Source | Endpoint | Use |
|---|---|---|
| EIA Open Data | `petroleum/crd/crpdn` | Annual crude oil production by state (2000–present) |
| FRED | `DCOILWTICO` | Live WTI spot price for revenue calculations |

**Units note:** EIA returns crude production in `MBBL` (thousand barrels). The normalizer multiplies by 1000 so all downstream code (charts, KPIs, revenue) operates in barrels and dollars consistently.

---

## Run Locally

```bash
# 1. Install
npm install

# 2. Add API keys
cp .env.example .env.local
# fill in EIA_API_KEY, FRED_API_KEY, and at least one of GROQ/GEMINI/COHERE

# 3. Dev server
npm run dev
# → http://localhost:3000
```

Get keys (all free):
- EIA: https://www.eia.gov/opendata/register.php
- FRED: https://fred.stlouisfed.org/docs/api/api_key.html
- Groq: https://console.groq.com (recommended primary)

---

## AI Tools Used

Per hackathon Rule #1 ("Use any AI coding tools. Document your usage in your README."):

- **Claude Code (Sonnet/Opus)** — primary engineering collaborator. Scaffolded the OLS forecasting engine, Arps decline curve, Newton-Raphson IRR solver, and the three-provider AI fallback chain. Drove the data-verification panel, the map overlay toggle, and the EIA units fix.
- **Groq (LLaMA 3.3 70B)**, **Google Gemini 2.0 Flash**, **Cohere Command-R+** — runtime AI providers powering the Research Assistant via the fallback chain.

The biggest force-multiplier was using Claude to keep the financial math honest — having a second pair of eyes on IRR sign conventions and decline-rate units saved several silent-error classes that the UI alone could not surface.

---

## Submission Checklist

- [x] Code committed and pushed to `main`
- [x] Documentation: data sources, forecasting approach, KPI definitions, system design, key insights — all under [`docs/`](docs/)
- [x] Live deployment URL (above) — functional at the deadline
- [x] 5-minute walkthrough video — linked in [`docs/walkthrough.md`](docs/walkthrough.md)
- [x] Tier 1 — Data Collection, Data Preparation, Forecasting Engine, Core KPI, System Interface, AI Integration, Documentation
- [x] Tier 1 (scope update) — Geographic Visualization (with overlay toggle), Conversational AI Agent
- [x] Tier 2 — Custom KPIs (5 + Relative Performance Index), Data Provenance, Live Data Refresh
- [x] Tier 2 (scope update) — Well Economics Calculator (integrated with map)

---

## License

Submitted for the CDF Energy AI Hackathon. Public data sources only (EIA, FRED).
