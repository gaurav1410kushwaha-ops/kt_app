import { useMemo, useState } from 'react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { api, fmtUSD, fmtCompact, fmtPct, fmtNum } from '../api.js';
import {
  Card, StatTile, PageHeader, Spinner, ErrorState, Badge,
  useAsync, PALETTE, tooltipStyle,
} from '../components/ui.jsx';

const RANGES = [
  { label: '7d', days: 7 },
  { label: '14d', days: 14 },
  { label: '30d', days: 30 },
];

export default function Visibility() {
  const [days, setDays] = useState(30);
  const since = useMemo(
    () => new Date(Date.now() - days * 86400000).toISOString(),
    [days]
  );
  const q = `?since=${encodeURIComponent(since)}`;

  const { loading, error, data } = useAsync(
    () => Promise.all([
      api.summary(q), api.timeseries(q), api.byModel(q),
      api.byApp(q), api.byTask(q), api.events(12),
    ]),
    [days]
  );

  if (loading) return <Spinner />;
  if (error) return <ErrorState error={error} />;
  const [summary, ts, byModel, byApp, byTask, events] = data;

  const series = ts.map((r) => ({ ...r, date: r.bucket.slice(5) }));

  return (
    <div>
      <PageHeader eyebrow="Pillar 1" title="Visibility & Measurement"
        description="Capture all token usage across models, apps, agents and users — with real-time dashboards for cost, volume, latency and quality.">
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 text-sm shadow-sm">
          {RANGES.map((r) => (
            <button key={r.days} onClick={() => setDays(r.days)}
              className={`rounded-md px-3 py-1 font-medium transition ${days === r.days ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
              {r.label}
            </button>
          ))}
        </div>
      </PageHeader>

      {/* KPI tiles */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Total spend" value={fmtUSD(summary.cost_usd)} accent="brand" icon="💰"
          sub={`${fmtNum(summary.calls)} calls · ${fmtUSD(summary.cost_per_1k_calls)}/1k calls`} />
        <StatTile label="Tokens processed" value={fmtCompact(summary.total_tokens)} accent="sky" icon="🔢"
          sub={`${fmtCompact(summary.prompt_tokens)} in · ${fmtCompact(summary.completion_tokens)} out`} />
        <StatTile label="Avg latency" value={`${Math.round(summary.avg_latency_ms)} ms`} accent="amber" icon="⏱️"
          sub={`Success rate ${fmtPct(summary.success_rate)}`} />
        <StatTile label="Cache hit rate" value={fmtPct(summary.cache_hit_rate)} accent="green" icon="⚡"
          sub={`${fmtCompact(summary.cached_tokens)} cached tokens`} />
      </div>

      {/* Trends */}
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2" title="Cost & token volume over time" subtitle="Daily spend with token throughput">
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={series} margin={{ left: -10, right: 8, top: 8 }}>
              <defs>
                <linearGradient id="cost" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6d4ee6" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#6d4ee6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#94a3b8" />
              <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" tickFormatter={(v) => `$${v}`} />
              <Tooltip {...tooltipStyle()} formatter={(v, n) => n === 'cost_usd' ? [fmtUSD(v), 'Cost'] : [fmtCompact(v), 'Tokens']} />
              <Area type="monotone" dataKey="cost_usd" stroke="#6d4ee6" strokeWidth={2} fill="url(#cost)" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Spend by task type" subtitle="Where the tokens go">
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={byTask} dataKey="cost_usd" nameKey="key" innerRadius={55} outerRadius={95} paddingAngle={2}>
                {byTask.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
              </Pie>
              <Tooltip {...tooltipStyle()} formatter={(v, n) => [fmtUSD(v), n]} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Breakdowns */}
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card title="Spend by model" subtitle="Model portfolio cost distribution">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={byModel} layout="vertical" margin={{ left: 20, right: 16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11 }} stroke="#94a3b8" tickFormatter={(v) => `$${v}`} />
              <YAxis type="category" dataKey="key" width={130} tick={{ fontSize: 11 }} stroke="#94a3b8" />
              <Tooltip {...tooltipStyle()} formatter={(v) => [fmtUSD(v), 'Cost']} />
              <Bar dataKey="cost_usd" radius={[0, 6, 6, 0]}>
                {byModel.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Top applications" subtitle="Usage by app / workload">
          <div className="space-y-2">
            {byApp.slice(0, 7).map((a, i) => {
              const max = byApp[0].cost_usd || 1;
              return (
                <div key={a.key}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{a.key}</span>
                    <span className="text-slate-500">{fmtUSD(a.cost_usd)} · {fmtNum(a.calls)} calls</span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full" style={{ width: `${(a.cost_usd / max) * 100}%`, background: PALETTE[i % PALETTE.length] }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Recent feed */}
      <Card className="mt-6" title="Live usage feed" subtitle="Most recent token events (audit lineage)">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-slate-400">
              <tr className="border-b border-slate-100">
                <th className="py-2 pr-4 font-medium">Time</th>
                <th className="py-2 pr-4 font-medium">Team</th>
                <th className="py-2 pr-4 font-medium">App</th>
                <th className="py-2 pr-4 font-medium">Model</th>
                <th className="py-2 pr-4 font-medium">Task</th>
                <th className="py-2 pr-4 text-right font-medium">Tokens</th>
                <th className="py-2 pr-4 text-right font-medium">Latency</th>
                <th className="py-2 text-right font-medium">Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {events.map((e) => (
                <tr key={e.id} className="hover:bg-slate-50">
                  <td className="py-2 pr-4 text-slate-500">{new Date(e.ts).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
                  <td className="py-2 pr-4 font-medium text-slate-700">{e.team}</td>
                  <td className="py-2 pr-4 text-slate-600">{e.app}</td>
                  <td className="py-2 pr-4"><Badge tone="brand">{e.model}</Badge></td>
                  <td className="py-2 pr-4 text-slate-600">{e.task_type}</td>
                  <td className="py-2 pr-4 text-right tabular-nums text-slate-600">{fmtNum(e.prompt_tokens + e.completion_tokens)}{e.cached ? ' ⚡' : ''}</td>
                  <td className="py-2 pr-4 text-right tabular-nums text-slate-500">{e.latency_ms} ms</td>
                  <td className="py-2 text-right tabular-nums font-medium text-slate-800">{fmtUSD(e.cost_usd, 4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
