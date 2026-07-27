# TokenOps Platform

> Manage tokens as a strategic resource to scale AI with control, efficiency and impact.

A full-stack implementation of the **TokenOps Framework** — treating LLM tokens as a
managed enterprise resource across their end-to-end lifecycle: **Plan → Optimize →
Operate → Govern → Improve**.

The app turns the framework's five pillars into working dashboards backed by a real
ingestion API and database, so token usage isn't just a diagram — it's measured,
optimized, routed, governed and charged back.

![Overview](docs/overview.png)

## The 5 Pillars (and where they live in the app)

| # | Pillar | Route | What it does |
|---|--------|-------|--------------|
| 1 | **Visibility & Measurement** | `/visibility` | KPIs, cost/volume trends, spend by model/app/task, live audit feed |
| 2 | **Optimization & Efficiency** | `/optimization` | Cache savings, model-downshift opportunities, projected % savings |
| 3 | **Routing & Model Strategy** | `/routing` | Model portfolio (open/closed/fine-tuned/local), a dynamic routing simulator, active routing rules |
| 4 | **Governance & Controls** | `/governance` | Toggleable policies & guardrails, budget/quota status, audit retention |
| 5 | **Chargeback & Value Realization** | `/chargeback` | Cost allocation, editable budgets, showback/chargeback ledger, ROI |

Plus an **API demo** (`/ingest`) showing the *Data & Instrumentation* enabler: emit a
token event and watch it flow into the dashboards.

## Architecture

```
kt_app/
├── server/                 # Node + Express + built-in node:sqlite (no native deps)
│   └── src/
│       ├── index.js        # API + serves built client in production
│       ├── db.js           # schema & migrations
│       ├── pricing.js      # model catalog + cost calculation
│       ├── seed.js         # ~30 days of realistic sample usage
│       └── routes/         # events, metrics, governance, routing
└── client/                 # React + Vite + Tailwind v4 + Recharts
    └── src/
        ├── pages/          # one page per pillar + overview + ingest
        └── components/     # Layout (pillar nav) + UI primitives
```

Cost is always computed **server-side** from token counts and the model pricing table,
so ingested events only need raw token usage.

## Quick start

```bash
npm install          # installs server + client workspaces
npm run seed         # generate ~30 days of sample token usage
npm run dev          # runs API (:4000) and Vite dev server (:5173) together
```

Open **http://localhost:5173**. The Vite dev server proxies `/api` to the backend.

### Production-style run

```bash
npm run build        # build the client to client/dist
npm start            # API serves the built SPA on http://localhost:4000
```

## API

Base URL `/api`.

| Method | Endpoint | Purpose |
|--------|----------|---------|
| `GET` | `/health` | Liveness + event count |
| `POST` | `/events` | Ingest one event or an array (server computes cost) |
| `GET` | `/events?limit=` | Recent events (audit feed) |
| `GET` | `/metrics/summary` | KPI totals (supports `?since,until,team,app,model`) |
| `GET` | `/metrics/timeseries` | Daily/hourly cost & tokens (`?bucket=hour`) |
| `GET` | `/metrics/by-model \| by-app \| by-team \| by-task` | Grouped breakdowns |
| `GET` | `/metrics/optimization` | Cache + downshift savings, projected % |
| `GET` | `/governance/chargeback` | Per-team spend vs budget (MTD) |
| `GET/PUT` | `/governance/budgets[/:team]` | Read / set team budgets |
| `GET/PATCH` | `/governance/policies[/:id]` | Read / toggle policies |
| `GET` | `/routing/models \| /rules` | Model portfolio & routing rules |
| `POST` | `/routing/recommend` | Score models for a task by cost/quality/latency |

### Example: ingest an event

```bash
curl -X POST http://localhost:4000/api/events \
  -H 'content-type: application/json' \
  -d '{"team":"Sales","app":"email-drafter","model":"claude-sonnet-5",
       "task_type":"summarization","prompt_tokens":1800,"completion_tokens":400}'
# → {"ingested":1,"cost_usd":0.011400}
```

## Notes

- **SQLite** is Node's built-in `node:sqlite` (run with `--experimental-sqlite`, wired
  into the npm scripts) — no native build step, no external database.
- Model prices, ROI multipliers and sample data are **illustrative** for demonstration.
- The DB file lives at `server/data/tokenops.db` and is gitignored; run `npm run seed`
  to (re)create it.
