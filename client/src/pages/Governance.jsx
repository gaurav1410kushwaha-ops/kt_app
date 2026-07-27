import { useState } from 'react';
import { api, fmtUSD, fmtPct } from '../api.js';
import { Card, PageHeader, Spinner, ErrorState, Badge, StatTile, useAsync } from '../components/ui.jsx';

const CAT_ICON = { privacy: '🔒', safety: '🧯', 'rate-limit': '🚦', usage: '📏', access: '🔑' };
const SEV_TONE = { block: 'rose', warn: 'amber', info: 'sky' };

function Toggle({ on, onChange }) {
  return (
    <button onClick={() => onChange(!on)}
      className={`relative h-5 w-9 rounded-full transition ${on ? 'bg-brand-600' : 'bg-slate-300'}`}>
      <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${on ? 'left-[18px]' : 'left-0.5'}`} />
    </button>
  );
}

export default function Governance() {
  const { loading, error, data } = useAsync(() => Promise.all([api.policies(), api.chargeback()]), []);
  const [policies, setPolicies] = useState(null);

  if (loading) return <Spinner />;
  if (error) return <ErrorState error={error} />;
  const [initialPolicies, chargeback] = data;
  const list = policies ?? initialPolicies;

  const toggle = async (p) => {
    const next = list.map((x) => x.id === p.id ? { ...x, enabled: p.enabled ? 0 : 1 } : x);
    setPolicies(next);
    try { await api.togglePolicy(p.id, !p.enabled); }
    catch { setPolicies(list); }
  };

  const active = list.filter((p) => p.enabled).length;
  const blocking = list.filter((p) => p.enabled && p.severity === 'block').length;
  const overBudget = chargeback.teams.filter((t) => t.status === 'over').length;
  const warnBudget = chargeback.teams.filter((t) => t.status === 'warn').length;

  return (
    <div>
      <PageHeader eyebrow="Pillar 4" title="Governance & Controls"
        description="Policies for usage, spend and access; guardrails for privacy, safety and compliance; quotas, budgets, rate limits and full audit lineage." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Active policies" value={active} accent="brand" icon="🛡️" sub={`${list.length} defined`} />
        <StatTile label="Blocking guardrails" value={blocking} accent="rose" icon="🧱" sub="hard-enforced" />
        <StatTile label="Budgets over limit" value={overBudget} accent={overBudget ? 'rose' : 'green'} icon="🚨" sub={`${warnBudget} approaching limit`} />
        <StatTile label="Audit retention" value="400 days" accent="sky" icon="🧾" sub="token-level lineage" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3" title="Policies & guardrails" subtitle="Toggle enforcement — changes persist to the API">
          <div className="space-y-2">
            {list.map((p) => (
              <div key={p.id} className="flex items-start gap-3 rounded-xl border border-slate-100 p-3">
                <span className="text-lg">{CAT_ICON[p.category] || '•'}</span>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-800">{p.name}</span>
                    <Badge tone={SEV_TONE[p.severity]}>{p.severity}</Badge>
                    <Badge tone="slate">{p.category}</Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">{p.description}</p>
                </div>
                <Toggle on={!!p.enabled} onChange={() => toggle(p)} />
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-2" title="Budget & quota status" subtitle="Team spend vs. monthly budget">
          <div className="space-y-3">
            {chargeback.teams.map((t) => {
              const pct = t.utilization ?? 0;
              const tone = t.status === 'over' ? 'bg-rose-500' : t.status === 'warn' ? 'bg-amber-500' : 'bg-emerald-500';
              return (
                <div key={t.team}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{t.team}</span>
                    <span className="text-slate-500">{fmtUSD(t.cost_usd)} / {t.budget_usd ? fmtUSD(t.budget_usd) : '—'}</span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full rounded-full ${tone}`} style={{ width: `${Math.min(100, pct * 100)}%` }} />
                  </div>
                  <div className="mt-0.5 text-right text-[10px] text-slate-400">{t.budget_usd ? fmtPct(pct) + ' used' : 'no budget set'}</div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
