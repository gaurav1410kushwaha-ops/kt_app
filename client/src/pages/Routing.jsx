import { useState } from 'react';
import { api, fmtUSD, fmtPct } from '../api.js';
import { Card, PageHeader, Spinner, ErrorState, Badge, useAsync } from '../components/ui.jsx';

const TIER_TONE = { closed: 'brand', open: 'green', 'fine-tuned': 'amber', local: 'sky' };
const TASKS = ['general', 'summarization', 'classification', 'extraction', 'code', 'chat', 'reasoning'];

function Slider({ label, value, onChange }) {
  return (
    <label className="block">
      <div className="flex items-center justify-between text-xs font-medium text-slate-600">
        <span>{label}</span><span className="tabular-nums text-brand-600">{Math.round(value * 100)}%</span>
      </div>
      <input type="range" min="0" max="1" step="0.05" value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1 w-full accent-brand-600" />
    </label>
  );
}

function Recommender() {
  const [task, setTask] = useState('summarization');
  const [wCost, setWCost] = useState(0.5);
  const [wQuality, setWQuality] = useState(0.35);
  const [wLatency, setWLatency] = useState(0.15);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      const r = await api.recommend({
        task_type: task, weightCost: wCost, weightQuality: wQuality, weightLatency: wLatency,
      });
      setResult(r);
    } finally { setBusy(false); }
  };

  return (
    <Card title="Dynamic routing simulator" subtitle="Match the right model to the right task by cost / quality / latency">
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Task type</span>
            <select value={task} onChange={(e) => setTask(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
              {TASKS.map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
          <Slider label="Weight: cost" value={wCost} onChange={setWCost} />
          <Slider label="Weight: quality" value={wQuality} onChange={setWQuality} />
          <Slider label="Weight: latency" value={wLatency} onChange={setWLatency} />
          <button onClick={run} disabled={busy}
            className="w-full rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-60">
            {busy ? 'Scoring…' : 'Recommend a model'}
          </button>
        </div>

        <div>
          {!result ? (
            <div className="grid h-full place-items-center rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
              Set your priorities and run the simulator to see the recommended model and ranked candidates.
            </div>
          ) : (
            <div>
              <div className="rounded-xl border border-brand-200 bg-brand-50 p-4">
                <p className="text-xs font-medium text-brand-600">Recommended for “{result.task_type}”</p>
                <p className="mt-1 text-lg font-bold text-brand-800">{result.recommendation.id}</p>
                <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-600">
                  <span>💵 {fmtUSD(result.recommendation.est_cost_usd, 4)}/call</span>
                  <span>🎯 {fmtPct(result.recommendation.quality)} quality</span>
                  <span>⏱️ {result.recommendation.avgLatencyMs} ms</span>
                </div>
              </div>
              <div className="mt-3 space-y-1.5">
                {result.candidates.slice(0, 5).map((c, i) => (
                  <div key={c.id} className="flex items-center gap-2 text-xs">
                    <span className="w-4 text-slate-400">{i + 1}</span>
                    <span className="flex-1 font-medium text-slate-700">{c.id}</span>
                    <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-brand-500" style={{ width: `${c.score * 100}%` }} />
                    </div>
                    <span className="w-10 text-right tabular-nums text-slate-500">{Math.round(c.score * 100)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}

export default function Routing() {
  const { loading, error, data } = useAsync(() => Promise.all([api.models(), api.rules()]), []);
  if (loading) return <Spinner />;
  if (error) return <ErrorState error={error} />;
  const [models, rules] = data;

  return (
    <div>
      <PageHeader eyebrow="Pillar 3" title="Routing & Model Strategy"
        description="Leverage a full model portfolio — open, closed, fine-tuned and local — and route dynamically on cost, quality, latency and availability." />

      <Recommender />

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card title="Model portfolio" subtitle="Open · closed · fine-tuned · local">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400">
                <tr className="border-b border-slate-100">
                  <th className="py-2 pr-3 font-medium">Model</th>
                  <th className="py-2 pr-3 font-medium">Tier</th>
                  <th className="py-2 pr-3 text-right font-medium">In $/M</th>
                  <th className="py-2 pr-3 text-right font-medium">Out $/M</th>
                  <th className="py-2 pr-3 text-right font-medium">Quality</th>
                  <th className="py-2 text-right font-medium">Latency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {models.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="py-2 pr-3 font-medium text-slate-700">{m.id}<div className="text-[10px] font-normal text-slate-400">{m.provider}</div></td>
                    <td className="py-2 pr-3"><Badge tone={TIER_TONE[m.tier]}>{m.tier}</Badge></td>
                    <td className="py-2 pr-3 text-right tabular-nums text-slate-600">${m.inputPerM}</td>
                    <td className="py-2 pr-3 text-right tabular-nums text-slate-600">${m.outputPerM}</td>
                    <td className="py-2 pr-3 text-right tabular-nums text-slate-600">{fmtPct(m.quality, 0)}</td>
                    <td className="py-2 text-right tabular-nums text-slate-500">{m.avgLatencyMs} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="Active routing rules" subtitle="Task → model policy in effect">
          <div className="space-y-2">
            {rules.map((r) => (
              <div key={r.id} className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                <Badge tone="slate">{r.task_type}</Badge>
                <span className="mt-0.5 text-slate-300">→</span>
                <div className="flex-1">
                  <Badge tone="brand">{r.target_model}</Badge>
                  <p className="mt-1 text-xs text-slate-500">{r.rationale}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
