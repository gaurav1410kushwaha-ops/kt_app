import { Router } from 'express';
import { db } from '../db.js';
import { MODELS } from '../pricing.js';

export const metrics = Router();

// Build a WHERE clause + params from optional filters shared by most endpoints.
function filters(q) {
  const where = [];
  const params = {};
  if (q.since) { where.push('ts >= @since'); params.since = q.since; }
  if (q.until) { where.push('ts <= @until'); params.until = q.until; }
  if (q.team) { where.push('team = @team'); params.team = q.team; }
  if (q.app) { where.push('app = @app'); params.app = q.app; }
  if (q.model) { where.push('model = @model'); params.model = q.model; }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  return { clause, params };
}

const TOTALS = (clause) => `
  SELECT
    COUNT(*)                                   AS calls,
    COALESCE(SUM(prompt_tokens),0)             AS prompt_tokens,
    COALESCE(SUM(completion_tokens),0)         AS completion_tokens,
    COALESCE(SUM(prompt_tokens+completion_tokens),0) AS total_tokens,
    COALESCE(SUM(cached_tokens),0)             AS cached_tokens,
    COALESCE(SUM(cost_usd),0)                  AS cost_usd,
    COALESCE(AVG(latency_ms),0)                AS avg_latency_ms,
    COALESCE(SUM(cached),0)                    AS cache_hits,
    COALESCE(SUM(success),0)                   AS successes
  FROM events ${clause}
`;

// KPI summary tiles for Visibility & Measurement.
metrics.get('/summary', (req, res) => {
  const { clause, params } = filters(req.query);
  const row = db.prepare(TOTALS(clause)).get(params);
  const cacheSavings = db.prepare(`
    SELECT COALESCE(SUM(cached_tokens),0) AS ct FROM events ${clause}
  `).get(params);
  res.json({
    ...row,
    cache_hit_rate: row.calls ? row.cache_hits / row.calls : 0,
    success_rate: row.calls ? row.successes / row.calls : 0,
    cost_per_1k_calls: row.calls ? (row.cost_usd / row.calls) * 1000 : 0,
    cached_tokens: cacheSavings.ct,
  });
});

// Time series bucketed by day (default) or hour.
metrics.get('/timeseries', (req, res) => {
  const { clause, params } = filters(req.query);
  const bucket = req.query.bucket === 'hour' ? '%Y-%m-%dT%H:00' : '%Y-%m-%d';
  const rows = db.prepare(`
    SELECT strftime('${bucket}', ts) AS bucket,
           COUNT(*) AS calls,
           SUM(prompt_tokens+completion_tokens) AS total_tokens,
           SUM(cost_usd) AS cost_usd,
           AVG(latency_ms) AS avg_latency_ms
    FROM events ${clause}
    GROUP BY bucket ORDER BY bucket ASC
  `).all(params);
  res.json(rows);
});

function groupBy(column) {
  return (req, res) => {
    const { clause, params } = filters(req.query);
    const rows = db.prepare(`
      SELECT ${column} AS key,
             COUNT(*) AS calls,
             SUM(prompt_tokens+completion_tokens) AS total_tokens,
             SUM(cost_usd) AS cost_usd,
             AVG(latency_ms) AS avg_latency_ms
      FROM events ${clause}
      GROUP BY ${column} ORDER BY cost_usd DESC
    `).all(params);
    res.json(rows);
  };
}

metrics.get('/by-model', groupBy('model'));
metrics.get('/by-app', groupBy('app'));
metrics.get('/by-team', groupBy('team'));
metrics.get('/by-task', groupBy('task_type'));

// Optimization & Efficiency: cache impact + potential savings from downshifting.
metrics.get('/optimization', (req, res) => {
  const { clause, params } = filters(req.query);
  const totals = db.prepare(TOTALS(clause)).get(params);

  // Cache savings: cached prompt tokens billed at 10% instead of 100%.
  const cacheRows = db.prepare(`
    SELECT model, SUM(cached_tokens) AS ct FROM events ${clause} GROUP BY model
  `).all(params);
  let cacheSavings = 0;
  for (const r of cacheRows) {
    const m = MODELS[r.model];
    if (m) cacheSavings += (r.ct / 1_000_000) * m.inputPerM * 0.9;
  }

  // Downshift opportunity: cost of "general"/"fast" tasks currently on frontier models.
  const heavyOnFrontier = db.prepare(`
    SELECT model, task_type, SUM(cost_usd) AS cost, SUM(prompt_tokens) AS pt, SUM(completion_tokens) AS ct
    FROM events ${clause}
    ${clause ? 'AND' : 'WHERE'} model IN ('claude-opus-5','gpt-4o')
      AND task_type IN ('general','classification','extraction','summarization')
    GROUP BY model, task_type
  `).all(params);
  let downshiftSavings = 0;
  const cheap = MODELS['claude-haiku-4-5'];
  for (const r of heavyOnFrontier) {
    const cheaper = (r.pt / 1_000_000) * cheap.inputPerM + (r.ct / 1_000_000) * cheap.outputPerM;
    downshiftSavings += Math.max(0, r.cost - cheaper);
  }

  res.json({
    total_cost_usd: totals.cost_usd,
    cached_tokens: totals.cached_tokens,
    cache_hit_rate: totals.calls ? totals.cache_hits / totals.calls : 0,
    cache_savings_usd: Number(cacheSavings.toFixed(2)),
    downshift_savings_usd: Number(downshiftSavings.toFixed(2)),
    projected_savings_pct: totals.cost_usd
      ? Math.min(0.4, (cacheSavings + downshiftSavings) / (totals.cost_usd + cacheSavings))
      : 0,
  });
});

// Distinct filter values for the UI dropdowns.
metrics.get('/dimensions', (_req, res) => {
  const cols = ['team', 'app', 'model', 'task_type', 'environment'];
  const out = {};
  for (const c of cols) {
    out[c] = db.prepare(`SELECT DISTINCT ${c} AS v FROM events ORDER BY v`).all().map((r) => r.v);
  }
  res.json(out);
});
