const BASE = '/api';

async function req(path, options) {
  const res = await fetch(BASE + path, {
    headers: { 'content-type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`${res.status} ${res.statusText}: ${body}`);
  }
  return res.json();
}

export const api = {
  health: () => req('/health'),
  summary: (q = '') => req(`/metrics/summary${q}`),
  timeseries: (q = '') => req(`/metrics/timeseries${q}`),
  byModel: (q = '') => req(`/metrics/by-model${q}`),
  byApp: (q = '') => req(`/metrics/by-app${q}`),
  byTeam: (q = '') => req(`/metrics/by-team${q}`),
  byTask: (q = '') => req(`/metrics/by-task${q}`),
  optimization: (q = '') => req(`/metrics/optimization${q}`),
  dimensions: () => req('/metrics/dimensions'),
  events: (limit = 25) => req(`/events?limit=${limit}`),
  ingest: (body) => req('/events', { method: 'POST', body: JSON.stringify(body) }),
  chargeback: () => req('/governance/chargeback'),
  budgets: () => req('/governance/budgets'),
  setBudget: (team, body) => req(`/governance/budgets/${encodeURIComponent(team)}`, { method: 'PUT', body: JSON.stringify(body) }),
  policies: () => req('/governance/policies'),
  togglePolicy: (id, enabled) => req(`/governance/policies/${id}`, { method: 'PATCH', body: JSON.stringify({ enabled }) }),
  models: () => req('/routing/models'),
  rules: () => req('/routing/rules'),
  recommend: (body) => req('/routing/recommend', { method: 'POST', body: JSON.stringify(body) }),
};

// --- formatting helpers ---
export const fmtUSD = (n, digits = 2) =>
  `$${(n ?? 0).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;

export const fmtNum = (n) => (n ?? 0).toLocaleString('en-US');

export const fmtCompact = (n) =>
  Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n ?? 0);

export const fmtPct = (n, digits = 1) => `${((n ?? 0) * 100).toFixed(digits)}%`;

export const fmtTokens = (n) => `${fmtCompact(n)} tok`;
