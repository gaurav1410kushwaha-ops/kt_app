import { Router } from 'express';
import { db } from '../db.js';
import { costFor, modelMeta, DEFAULT_MODEL } from '../pricing.js';

export const events = Router();

const insert = db.prepare(`
  INSERT INTO events
    (ts, team, app, environment, "user", model, task_type,
     prompt_tokens, completion_tokens, cached_tokens, latency_ms, cost_usd, cached, success)
  VALUES
    (@ts, @team, @app, @environment, @user, @model, @task_type,
     @prompt_tokens, @completion_tokens, @cached_tokens, @latency_ms, @cost_usd, @cached, @success)
`);

function normalize(e) {
  const model = e.model || DEFAULT_MODEL;
  const promptTokens = Math.max(0, Math.round(e.prompt_tokens ?? e.promptTokens ?? 0));
  const completionTokens = Math.max(0, Math.round(e.completion_tokens ?? e.completionTokens ?? 0));
  const cachedTokens = Math.max(0, Math.round(e.cached_tokens ?? e.cachedTokens ?? 0));
  // Cached prompt tokens are billed at a fraction (~10%) of input price.
  const meta = modelMeta(model);
  const billablePrompt = Math.max(0, promptTokens - cachedTokens);
  let cost = costFor(model, billablePrompt, completionTokens);
  if (cachedTokens && meta) cost += (cachedTokens / 1_000_000) * meta.inputPerM * 0.1;
  return {
    ts: e.ts || new Date().toISOString(),
    team: e.team || 'unassigned',
    app: e.app || 'unknown',
    environment: e.environment || 'prod',
    user: e.user ?? null,
    model,
    task_type: e.task_type || e.taskType || 'general',
    prompt_tokens: promptTokens,
    completion_tokens: completionTokens,
    cached_tokens: cachedTokens,
    latency_ms: Math.max(0, Math.round(e.latency_ms ?? e.latencyMs ?? (meta?.avgLatencyMs ?? 0))),
    cost_usd: Number(cost.toFixed(6)),
    cached: e.cached ? 1 : 0,
    success: e.success === false ? 0 : 1,
  };
}

// Ingest one event or a batch: accepts an object or an array.
events.post('/', (req, res) => {
  const payload = Array.isArray(req.body) ? req.body : [req.body];
  if (!payload.length || !payload[0]) {
    return res.status(400).json({ error: 'Provide an event object or a non-empty array of events.' });
  }
  const rows = payload.map(normalize);
  try {
    db.exec('BEGIN'); // wrap batch inserts in one transaction
    for (const r of rows) insert.run(r);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    return res.status(500).json({ error: String(err.message || err) });
  }
  const totalCost = rows.reduce((s, r) => s + r.cost_usd, 0);
  res.status(201).json({ ingested: rows.length, cost_usd: Number(totalCost.toFixed(6)) });
});

// Recent events feed for the visibility dashboard.
events.get('/', (req, res) => {
  const limit = Math.min(500, Math.max(1, parseInt(req.query.limit) || 50));
  const rows = db.prepare(
    `SELECT * FROM events ORDER BY ts DESC, id DESC LIMIT ?`
  ).all(limit);
  res.json(rows);
});
