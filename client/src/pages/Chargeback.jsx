import { useState } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { api, fmtUSD, fmtPct, fmtNum } from '../api.js';
import { Card, PageHeader, Spinner, ErrorState, Badge, StatTile, useAsync, PALETTE, tooltipStyle } from '../components/ui.jsx';

const STATUS_TONE = { over: 'rose', warn: 'amber', ok: 'green' };
// Illustrative value multiplier: business value generated per $1 of AI spend, by team.
const ROI_MULT = {
  'Customer Support': 6.2, Sales: 9.4, Engineering: 5.1,
  Marketing: 4.3, 'Data Science': 3.8, Legal: 2.9,
};

export default function Chargeback() {
  const { loading, error, data } = useAsync(() => api.chargeback(), []);
  const [rows, setRows] = useState(null);
  const [edit, setEdit] = useState({});

  if (loading) return <Spinner />;
  if (error) return <ErrorState error={error} />;
  const cb = data;
  const teams = rows ?? cb.teams;

  const saveBudget = async (team) => {
    const val = Number(edit[team]);
    if (!Number.isFinite(val) || val < 0) return;
    await api.setBudget(team, { monthly_usd: val });
    const pct = val ? teams.find((t) => t.team === team).cost_usd / val : null;
    const status = pct == null ? 'ok' : pct >= 1 ? 'over' : pct >= 0.8 ? 'warn' : 'ok';
    setRows(teams.map((t) => t.team === team ? { ...t, budget_usd: val, utilization: pct, status } : t));
    setEdit((e) => ({ ...e, [team]: undefined }));
  };

  const totalValue = teams.reduce((s, t) => s + t.cost_usd * (ROI_MULT[t.team] || 4), 0);
  const roi = cb.total_spend_usd ? totalValue / cb.total_spend_usd : 0;
  const pie = teams.map((t) => ({ name: t.team, value: t.cost_usd }));

  return (
    <div>
      <PageHeader eyebrow="Pillar 5" title="Chargeback & Value Realization"
        description="Allocate costs to teams, products and use cases; run showback / chargeback; measure AI ROI and drive accountable, smarter demand." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Allocated spend (MTD)" value={fmtUSD(cb.total_spend_usd)} accent="brand" icon="🪙"
          sub={`across ${teams.length} teams`} />
        <StatTile label="Total budget" value={fmtUSD(cb.total_budget_usd)} accent="sky" icon="🎯"
          sub={`${fmtPct(cb.total_budget_usd ? cb.total_spend_usd / cb.total_budget_usd : 0)} utilized`} />
        <StatTile label="Est. value generated" value={fmtUSD(totalValue)} accent="green" icon="📈"
          sub="business impact of AI" />
        <StatTile label="Blended ROI" value={`${roi.toFixed(1)}×`} accent="amber" icon="💎"
          sub="value per $1 of AI spend" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-2" title="Cost allocation" subtitle="Showback split by team">
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={pie} dataKey="value" nameKey="name" innerRadius={55} outerRadius={95} paddingAngle={2}>
                {pie.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
              </Pie>
              <Tooltip {...tooltipStyle()} formatter={(v, n) => [fmtUSD(v), n]} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </Card>

        <Card className="lg:col-span-3" title="Chargeback ledger" subtitle="Spend, budget and ROI by team — budgets are editable">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400">
                <tr className="border-b border-slate-100">
                  <th className="py-2 pr-3 font-medium">Team</th>
                  <th className="py-2 pr-3 text-right font-medium">Spend</th>
                  <th className="py-2 pr-3 text-right font-medium">Calls</th>
                  <th className="py-2 pr-3 font-medium">Budget</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 text-right font-medium">ROI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {teams.map((t) => (
                  <tr key={t.team} className="hover:bg-slate-50">
                    <td className="py-2 pr-3 font-medium text-slate-700">{t.team}</td>
                    <td className="py-2 pr-3 text-right tabular-nums text-slate-700">{fmtUSD(t.cost_usd)}</td>
                    <td className="py-2 pr-3 text-right tabular-nums text-slate-500">{fmtNum(t.calls)}</td>
                    <td className="py-2 pr-3">
                      <div className="flex items-center gap-1">
                        <span className="text-slate-400">$</span>
                        <input
                          type="number"
                          value={edit[t.team] ?? t.budget_usd ?? ''}
                          onChange={(e) => setEdit((s) => ({ ...s, [t.team]: e.target.value }))}
                          onBlur={() => edit[t.team] !== undefined && saveBudget(t.team)}
                          onKeyDown={(e) => e.key === 'Enter' && saveBudget(t.team)}
                          className="w-20 rounded-md border border-slate-200 px-2 py-1 text-xs tabular-nums focus:border-brand-400 focus:outline-none"
                        />
                      </div>
                    </td>
                    <td className="py-2 pr-3"><Badge tone={STATUS_TONE[t.status]}>{t.status}{t.utilization != null ? ` · ${fmtPct(t.utilization, 0)}` : ''}</Badge></td>
                    <td className="py-2 text-right tabular-nums font-semibold text-emerald-700">{(ROI_MULT[t.team] || 4).toFixed(1)}×</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[11px] text-slate-400">
            Edit a budget and press Enter to persist it — the Governance quotas update in step. ROI multipliers are illustrative business-value estimates.
          </p>
        </Card>
      </div>
    </div>
  );
}
