import { Router } from 'express';
import { db } from '../db.js';
import { MODELS } from '../pricing.js';

export const routing = Router();

// The model portfolio (open / closed / fine-tuned / local).
routing.get('/models', (_req, res) => {
  const list = Object.entries(MODELS).map(([id, m]) => ({ id, ...m }));
  res.json(list);
});

routing.get('/rules', (_req, res) => {
  res.json(db.prepare('SELECT * FROM routing_rules ORDER BY priority ASC, id ASC').all());
});

// Recommend a model for a task, balancing cost / quality / latency.
// weightCost + weightQuality + weightLatency need not sum to 1; they are normalized.
routing.post('/recommend', (req, res) => {
  const {
    task_type = 'general',
    estPromptTokens = 1500,
    estCompletionTokens = 500,
    weightCost = 0.5,
    weightQuality = 0.35,
    weightLatency = 0.15,
    maxLatencyMs = null,
    allowTiers = null, // e.g. ['closed','open']
  } = req.body || {};

  const wsum = weightCost + weightQuality + weightLatency || 1;
  const wc = weightCost / wsum, wq = weightQuality / wsum, wl = weightLatency / wsum;

  const entries = Object.entries(MODELS)
    .filter(([, m]) => !allowTiers || allowTiers.includes(m.tier))
    .filter(([, m]) => maxLatencyMs == null || m.avgLatencyMs <= maxLatencyMs)
    .map(([id, m]) => {
      const cost = (estPromptTokens / 1_000_000) * m.inputPerM
                 + (estCompletionTokens / 1_000_000) * m.outputPerM;
      return { id, ...m, est_cost_usd: cost };
    });

  if (!entries.length) return res.json({ recommendation: null, candidates: [] });

  const maxCost = Math.max(...entries.map((e) => e.est_cost_usd)) || 1;
  const maxLat = Math.max(...entries.map((e) => e.avgLatencyMs)) || 1;

  const scored = entries.map((e) => {
    // Normalize: lower cost/latency is better, higher quality is better.
    const costScore = 1 - e.est_cost_usd / maxCost;
    const latScore = 1 - e.avgLatencyMs / maxLat;
    const score = wc * costScore + wq * e.quality + wl * latScore;
    return { ...e, score: Number(score.toFixed(4)), est_cost_usd: Number(e.est_cost_usd.toFixed(6)) };
  }).sort((a, b) => b.score - a.score);

  res.json({ task_type, recommendation: scored[0], candidates: scored });
});
