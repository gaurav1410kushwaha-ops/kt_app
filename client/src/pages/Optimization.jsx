import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { api, fmtUSD, fmtPct, fmtCompact } from '../api.js';
import { Card, StatTile, PageHeader, Spinner, ErrorState, Badge, useAsync, PALETTE, tooltipStyle } from '../components/ui.jsx';

const LEVERS = [
  ['⚡', 'Token caching & deduplication', 'Reuse cached prompt prefixes (system prompts, RAG context). Cached tokens bill at ~10% of input price.'],
  ['✂️', 'Prompt & context optimization', 'Trim boilerplate, dedupe retrieved chunks, and remove low-signal context before the call.'],
  ['📐', 'Right-sizing context windows', 'Send only the tokens the task needs — over-stuffed windows inflate cost with no quality gain.'],
  ['🗜️', 'Compression & summarization', 'Summarize long histories and documents into compact, high-signal context.'],
];

export default function Optimization() {
  const { loading, error, data } = useAsync(
    () => Promise.all([api.optimization(), api.byModel(), api.summary()]),
    []
  );
  if (loading) return <Spinner />;
  if (error) return <ErrorState error={error} />;
  const [opt, byModel, summary] = data;

  const savingsData = [
    { name: 'Caching', value: opt.cache_savings_usd },
    { name: 'Model downshift', value: opt.downshift_savings_usd },
  ];
  const totalSavings = opt.cache_savings_usd + opt.downshift_savings_usd;

  return (
    <div>
      <PageHeader eyebrow="Pillar 2" title="Optimization & Efficiency"
        description="Drive cost down without losing quality: caching, prompt and context optimization, right-sizing and compression." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Current spend" value={fmtUSD(opt.total_cost_usd)} accent="brand" icon="💰" />
        <StatTile label="Identified savings" value={fmtUSD(totalSavings)} accent="green" icon="📉"
          sub={`~${fmtPct(opt.projected_savings_pct)} of spend`} />
        <StatTile label="Cache hit rate" value={fmtPct(opt.cache_hit_rate)} accent="sky" icon="⚡"
          sub={`${fmtCompact(opt.cached_tokens)} tokens cached`} />
        <StatTile label="Cache savings" value={fmtUSD(opt.cache_savings_usd)} accent="amber" icon="🧊"
          sub="vs. paying full input price" />
      </div>

      {/* Framework outcome callout */}
      <div className="mt-6 rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-white p-5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-2xl">🎯</span>
          <div>
            <p className="text-sm font-semibold text-emerald-800">
              Projected {fmtPct(opt.projected_savings_pct)} lower token spend
            </p>
            <p className="text-xs text-emerald-700">
              Aligned with the TokenOps outcome of <b>20–40% lower spend</b> through optimization and smart routing.
              Realizing all identified savings would cut monthly spend by <b>{fmtUSD(totalSavings)}</b>.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card title="Savings opportunity breakdown" subtitle="Where efficiency gains come from">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={savingsData} margin={{ left: 0, right: 16, top: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#94a3b8" />
              <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" tickFormatter={(v) => `$${v}`} />
              <Tooltip {...tooltipStyle()} formatter={(v) => [fmtUSD(v), 'Savings']} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {savingsData.map((_, i) => <Cell key={i} fill={i === 0 ? '#20c997' : '#6d4ee6'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Cost efficiency by model" subtitle="Avg cost per 1k tokens (lower is leaner)">
          <div className="space-y-2">
            {byModel.map((m, i) => {
              const perK = m.total_tokens ? (m.cost_usd / m.total_tokens) * 1000 : 0;
              const max = Math.max(...byModel.map((x) => x.total_tokens ? (x.cost_usd / x.total_tokens) * 1000 : 0)) || 1;
              return (
                <div key={m.key}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{m.key}</span>
                    <span className="text-slate-500">{fmtUSD(perK, 4)}/1k tok</span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full" style={{ width: `${(perK / max) * 100}%`, background: PALETTE[i % PALETTE.length] }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <Card className="mt-6" title="Optimization levers" subtitle="The efficiency playbook">
        <div className="grid gap-4 sm:grid-cols-2">
          {LEVERS.map(([icon, title, blurb]) => (
            <div key={title} className="flex gap-3 rounded-xl border border-slate-100 bg-slate-50/50 p-4">
              <span className="text-xl">{icon}</span>
              <div>
                <p className="text-sm font-semibold text-slate-800">{title}</p>
                <p className="mt-0.5 text-xs text-slate-500">{blurb}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone="green">Caching enabled</Badge>
          <Badge tone="brand">Dedup on RAG context</Badge>
          <Badge tone="sky">Context right-sizing</Badge>
          <Badge tone="amber">Summarization pipeline</Badge>
        </div>
      </Card>
    </div>
  );
}
