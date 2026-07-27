import { db, migrate, resetData } from './db.js';
import { MODELS, costFor, modelMeta } from './pricing.js';

migrate();
resetData();

const TEAMS = ['Customer Support', 'Sales', 'Engineering', 'Marketing', 'Data Science', 'Legal'];
const APPS = {
  'Customer Support': ['support-copilot', 'ticket-triage'],
  Sales: ['deal-summarizer', 'email-drafter'],
  Engineering: ['code-assistant', 'log-analyzer'],
  Marketing: ['content-studio', 'seo-writer'],
  'Data Science': ['insight-notebook', 'data-labeler'],
  Legal: ['contract-review', 'policy-qa'],
};
const TASKS = ['general', 'summarization', 'classification', 'extraction', 'code', 'chat', 'reasoning'];

// Which models each team tends to reach for (deliberately imperfect, so the
// optimization pillar has real savings to surface).
const TEAM_MODEL_MIX = {
  'Customer Support': ['claude-haiku-4-5', 'gpt-4o-mini', 'support-ft-mini', 'claude-sonnet-5'],
  Sales: ['claude-sonnet-5', 'gpt-4o', 'claude-haiku-4-5'],
  Engineering: ['claude-sonnet-5', 'claude-opus-5', 'llama-3.1-70b'],
  Marketing: ['gpt-4o', 'claude-sonnet-5', 'gpt-4o-mini'],
  'Data Science': ['claude-opus-5', 'llama-3.1-70b', 'llama-3.1-8b-local'],
  Legal: ['claude-opus-5', 'claude-sonnet-5'],
};
const TASK_BY_TEAM = {
  'Customer Support': ['chat', 'classification', 'summarization'],
  Sales: ['summarization', 'general', 'chat'],
  Engineering: ['code', 'reasoning', 'general'],
  Marketing: ['general', 'summarization'],
  'Data Science': ['reasoning', 'extraction', 'classification'],
  Legal: ['reasoning', 'extraction', 'summarization'],
};

const rand = (min, max) => min + Math.random() * (max - min);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min, max) => Math.floor(rand(min, max + 1));

const insert = db.prepare(`
  INSERT INTO events
    (ts, team, app, environment, "user", model, task_type,
     prompt_tokens, completion_tokens, cached_tokens, latency_ms, cost_usd, cached, success)
  VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
`);

const DAYS = 30;
const now = Date.now();
let count = 0;
let totalCost = 0;

db.exec('BEGIN');
for (let d = DAYS; d >= 0; d--) {
  // Weekday volume higher than weekend; slight upward trend toward today.
  const day = new Date(now - d * 86400000);
  const isWeekend = [0, 6].includes(day.getDay());
  const trend = 1 + (DAYS - d) / DAYS * 0.4;
  const base = (isWeekend ? 60 : 180) * trend;

  for (const team of TEAMS) {
    const calls = Math.round(base * rand(0.6, 1.4));
    for (let i = 0; i < calls; i++) {
      const app = pick(APPS[team]);
      const model = pick(TEAM_MODEL_MIX[team]);
      const meta = modelMeta(model);
      const task = pick(TASK_BY_TEAM[team]);
      const env = Math.random() < 0.85 ? 'prod' : 'staging';

      // Token sizes vary by task.
      let prompt = randInt(400, 4000);
      let completion = randInt(80, 1200);
      if (task === 'code' || task === 'reasoning') { prompt = randInt(1500, 8000); completion = randInt(300, 2500); }
      if (task === 'classification') { prompt = randInt(200, 900); completion = randInt(5, 40); }

      // Cache: repeated prompts (system prompts, RAG context) get cached.
      const cacheHit = Math.random() < 0.28;
      const cachedTokens = cacheHit ? Math.round(prompt * rand(0.3, 0.8)) : 0;

      const billablePrompt = Math.max(0, prompt - cachedTokens);
      let cost = costFor(model, billablePrompt, completion);
      if (cachedTokens) cost += (cachedTokens / 1_000_000) * meta.inputPerM * 0.1;

      const ts = new Date(day.getTime() + randInt(0, 86399) * 1000).toISOString();
      const latency = Math.round(meta.avgLatencyMs * rand(0.7, 1.6));
      const success = Math.random() < 0.985 ? 1 : 0;
      const user = `${team.split(' ')[0].toLowerCase()}.user${randInt(1, 12)}`;

      insert.run(ts, team, app, env, user, model, task,
        prompt, completion, cachedTokens, latency, Number(cost.toFixed(6)),
        cacheHit ? 1 : 0, success);
      count++;
      totalCost += cost;
    }
  }
}
db.exec('COMMIT');

// Budgets per team (monthly USD).
const budgets = {
  'Customer Support': 900, Sales: 700, Engineering: 2500,
  Marketing: 600, 'Data Science': 3000, Legal: 1200,
};
const bstmt = db.prepare('INSERT INTO budgets (team, monthly_usd, alert_pct) VALUES (?, ?, 0.8)');
for (const [team, usd] of Object.entries(budgets)) bstmt.run(team, usd);

// Governance policies.
const policies = [
  ['PII redaction before send', 'privacy', 'block', 'Strip emails, phone numbers and IDs from prompts before they reach external models.'],
  ['No prod PII to open models', 'privacy', 'block', 'Production data containing PII may only use approved closed or local models.'],
  ['Per-user rate limit', 'rate-limit', 'warn', 'Cap each user at 120 requests/minute to prevent runaway agents.'],
  ['Max output tokens', 'usage', 'warn', 'Default completion cap of 4k tokens unless explicitly overridden.'],
  ['Frontier model approval', 'access', 'warn', 'Use of claude-opus-5 / gpt-4o for bulk jobs requires team-lead approval.'],
  ['Prompt-injection guardrail', 'safety', 'block', 'Screen tool-calling agents for prompt-injection patterns.'],
  ['Audit trail retention', 'usage', 'info', 'Retain token-level lineage for 400 days for cost and compliance audits.'],
];
const pstmt = db.prepare('INSERT INTO policies (name, category, severity, description, enabled) VALUES (?,?,?,?,1)');
for (const p of policies) pstmt.run(...p);

// Routing rules (the "match the right model to the right task" pillar).
const rules = [
  ['classification', 'claude-haiku-4-5', 'Cheap, fast, accurate enough for label tasks.', 10],
  ['summarization', 'claude-haiku-4-5', 'Short-context summaries do not need a frontier model.', 20],
  ['chat', 'support-ft-mini', 'Fine-tuned support model beats generic on tone + cost.', 30],
  ['extraction', 'gpt-4o-mini', 'Structured extraction is reliable on small models.', 40],
  ['code', 'claude-sonnet-5', 'Strong coding quality at balanced cost.', 50],
  ['reasoning', 'claude-opus-5', 'Hard multi-step reasoning justifies the frontier tier.', 60],
  ['general', 'claude-sonnet-5', 'Balanced default for mixed workloads.', 100],
];
const rstmt = db.prepare('INSERT INTO routing_rules (task_type, target_model, rationale, priority) VALUES (?,?,?,?)');
for (const r of rules) rstmt.run(...r);

console.log(`Seeded ${count} events, ~$${totalCost.toFixed(2)} total cost across ${TEAMS.length} teams over ${DAYS} days.`);
console.log(`Budgets: ${Object.keys(budgets).length}, Policies: ${policies.length}, Routing rules: ${rules.length}.`);
