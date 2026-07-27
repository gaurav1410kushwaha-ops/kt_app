import { useState } from 'react';
import { api, fmtUSD } from '../api.js';
import { Card, PageHeader, Badge, useAsync, Spinner } from '../components/ui.jsx';

const TEAMS = ['Customer Support', 'Sales', 'Engineering', 'Marketing', 'Data Science', 'Legal'];
const TASKS = ['general', 'summarization', 'classification', 'extraction', 'code', 'chat', 'reasoning'];

export default function Ingest() {
  const { data: models, loading } = useAsync(() => api.models(), []);
  const [form, setForm] = useState({
    team: 'Sales', app: 'email-drafter', model: 'claude-sonnet-5',
    task_type: 'summarization', prompt_tokens: 1800, completion_tokens: 400, cached_tokens: 0,
  });
  const [log, setLog] = useState([]);
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const send = async () => {
    setBusy(true);
    try {
      const payload = {
        ...form,
        prompt_tokens: Number(form.prompt_tokens),
        completion_tokens: Number(form.completion_tokens),
        cached_tokens: Number(form.cached_tokens),
      };
      const res = await api.ingest(payload);
      setLog((l) => [{ ...payload, ...res, at: new Date().toLocaleTimeString() }, ...l].slice(0, 15));
    } catch (e) {
      setLog((l) => [{ error: String(e.message), at: new Date().toLocaleTimeString() }, ...l]);
    } finally { setBusy(false); }
  };

  if (loading) return <Spinner />;

  const curlExample = `curl -X POST http://localhost:4000/api/events \\
  -H 'content-type: application/json' \\
  -d '${JSON.stringify({ team: form.team, app: form.app, model: form.model, task_type: form.task_type, prompt_tokens: Number(form.prompt_tokens), completion_tokens: Number(form.completion_tokens) })}'`;

  return (
    <div>
      <PageHeader eyebrow="Enabler · Data & Instrumentation" title="Send Usage — API demo"
        description="TokenOps captures token events from every AI touchpoint via a single ingestion API. Send a synthetic event here and watch it flow into the dashboards." />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Emit a token event" subtitle="POST /api/events">
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-medium text-slate-600">Team
              <select value={form.team} onChange={set('team')} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                {TEAMS.map((t) => <option key={t}>{t}</option>)}
              </select>
            </label>
            <label className="text-xs font-medium text-slate-600">App
              <input value={form.app} onChange={set('app')} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </label>
            <label className="text-xs font-medium text-slate-600">Model
              <select value={form.model} onChange={set('model')} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                {models.map((m) => <option key={m.id}>{m.id}</option>)}
              </select>
            </label>
            <label className="text-xs font-medium text-slate-600">Task
              <select value={form.task_type} onChange={set('task_type')} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                {TASKS.map((t) => <option key={t}>{t}</option>)}
              </select>
            </label>
            <label className="text-xs font-medium text-slate-600">Prompt tokens
              <input type="number" value={form.prompt_tokens} onChange={set('prompt_tokens')} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums" />
            </label>
            <label className="text-xs font-medium text-slate-600">Completion tokens
              <input type="number" value={form.completion_tokens} onChange={set('completion_tokens')} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums" />
            </label>
            <label className="col-span-2 text-xs font-medium text-slate-600">Cached tokens (billed at ~10%)
              <input type="number" value={form.cached_tokens} onChange={set('cached_tokens')} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums" />
            </label>
          </div>
          <button onClick={send} disabled={busy}
            className="mt-4 w-full rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-60">
            {busy ? 'Sending…' : 'Send event →'}
          </button>

          <div className="mt-4">
            <p className="mb-1 text-xs font-medium text-slate-500">Same call over HTTP:</p>
            <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 text-[11px] leading-relaxed text-slate-100">{curlExample}</pre>
          </div>
        </Card>

        <Card title="Ingestion log" subtitle="Events accepted by the API (server computes cost)">
          {log.length === 0 ? (
            <div className="grid h-40 place-items-center text-xs text-slate-400">No events sent yet — try the form.</div>
          ) : (
            <div className="space-y-2">
              {log.map((r, i) => (
                <div key={i} className="rounded-lg border border-slate-100 p-3 text-xs">
                  {r.error ? (
                    <span className="text-rose-600">✗ {r.at} — {r.error}</span>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="green">✓ 201</Badge>
                      <span className="text-slate-400">{r.at}</span>
                      <span className="font-medium text-slate-700">{r.team}</span>
                      <span className="text-slate-500">· {r.model}</span>
                      <span className="ml-auto font-semibold text-brand-700">{fmtUSD(r.cost_usd, 5)}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
          <p className="mt-3 text-[11px] text-slate-400">
            After sending, open <b>Visibility</b> to see the event in the live feed and totals update.
          </p>
        </Card>
      </div>
    </div>
  );
}
