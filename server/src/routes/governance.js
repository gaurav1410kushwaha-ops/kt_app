import { Router } from 'express';
import { db } from '../db.js';

export const governance = Router();

// --- Budgets & chargeback (pillars: Governance + Chargeback) ---

// Per-team spend vs budget for the current calendar month.
governance.get('/chargeback', (req, res) => {
  const monthStart = req.query.since
    || new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();

  const spend = db.prepare(`
    SELECT team,
           SUM(cost_usd) AS cost_usd,
           SUM(prompt_tokens+completion_tokens) AS total_tokens,
           COUNT(*) AS calls
    FROM events WHERE ts >= ? GROUP BY team ORDER BY cost_usd DESC
  `).all(monthStart);

  const budgets = Object.fromEntries(
    db.prepare('SELECT team, monthly_usd, alert_pct FROM budgets').all().map((b) => [b.team, b])
  );

  const rows = spend.map((s) => {
    const b = budgets[s.team];
    const budget = b ? b.monthly_usd : null;
    const pct = budget ? s.cost_usd / budget : null;
    let status = 'ok';
    if (pct !== null) {
      if (pct >= 1) status = 'over';
      else if (pct >= (b.alert_pct ?? 0.8)) status = 'warn';
    }
    return { ...s, budget_usd: budget, utilization: pct, status };
  });

  const totalSpend = rows.reduce((a, r) => a + r.cost_usd, 0);
  const totalBudget = Object.values(budgets).reduce((a, b) => a + b.monthly_usd, 0);
  res.json({ month_start: monthStart, total_spend_usd: totalSpend, total_budget_usd: totalBudget, teams: rows });
});

governance.get('/budgets', (_req, res) => {
  res.json(db.prepare('SELECT * FROM budgets ORDER BY team').all());
});

governance.put('/budgets/:team', (req, res) => {
  const { team } = req.params;
  const monthly = Number(req.body.monthly_usd);
  const alert = req.body.alert_pct != null ? Number(req.body.alert_pct) : 0.8;
  if (!Number.isFinite(monthly) || monthly < 0) {
    return res.status(400).json({ error: 'monthly_usd must be a non-negative number' });
  }
  db.prepare(`
    INSERT INTO budgets (team, monthly_usd, alert_pct) VALUES (?, ?, ?)
    ON CONFLICT(team) DO UPDATE SET monthly_usd = excluded.monthly_usd, alert_pct = excluded.alert_pct
  `).run(team, monthly, alert);
  res.json(db.prepare('SELECT * FROM budgets WHERE team = ?').get(team));
});

// --- Policies (Governance & Controls) ---
governance.get('/policies', (_req, res) => {
  res.json(db.prepare('SELECT * FROM policies ORDER BY category, id').all());
});

governance.patch('/policies/:id', (req, res) => {
  const enabled = req.body.enabled ? 1 : 0;
  db.prepare('UPDATE policies SET enabled = ? WHERE id = ?').run(enabled, req.params.id);
  res.json(db.prepare('SELECT * FROM policies WHERE id = ?').get(req.params.id));
});
