import { Link } from 'react-router-dom';

const LIFECYCLE = ['Plan', 'Optimize', 'Operate', 'Govern', 'Improve'];

const PILLARS = [
  {
    n: 1, to: '/visibility', icon: '📊', title: 'Visibility & Measurement',
    points: ['Capture all token usage across models, apps, agents and users', 'Real-time dashboards and analytics', 'Track cost, volume, latency and quality by workload'],
  },
  {
    n: 2, to: '/optimization', icon: '⚡', title: 'Optimization & Efficiency',
    points: ['Prompt and context optimization', 'Token caching and deduplication', 'Right-sizing context windows', 'Compression and summarization strategies'],
  },
  {
    n: 3, to: '/routing', icon: '🔀', title: 'Routing & Model Strategy',
    points: ['Match the right model to the right task', 'Dynamic routing on cost, quality, latency', 'Leverage model portfolio (open, closed, fine-tuned, local)'],
  },
  {
    n: 4, to: '/governance', icon: '🛡️', title: 'Governance & Controls',
    points: ['Policies for usage, spend and access', 'Guardrails for data privacy, safety, compliance', 'Quotas, budgets and rate limits', 'Audit trails and lineage'],
  },
  {
    n: 5, to: '/chargeback', icon: '🪙', title: 'Chargeback & Value Realization',
    points: ['Allocate costs to teams, products and use cases', 'Showback / chargeback models', 'Measure AI ROI and business impact', 'Drive accountability and smarter demand'],
  },
];

const ENABLERS = [
  ['🗄️', 'Data & Instrumentation', 'Reliable data capture from all AI touchpoints'],
  ['🧩', 'Platform & Integration', 'APIs, gateways and telemetry built into the AI platform'],
  ['👥', 'People & Process', 'Clear ownership, roles and operating rhythms'],
  ['⚖️', 'Policy & Standards', 'Enterprise-wide policies, standards and best practices'],
  ['📈', 'Continuous Improvement', 'Experiment, learn and iterate to improve outcomes'],
];

const OUTCOMES = [
  ['💰', '20–40%', 'lower token spend', 'through optimization and smart routing'],
  ['🚀', 'Faster', 'delivery', 'with higher quality and better UX'],
  ['✅', 'Stronger', 'governance', 'and risk management at enterprise scale'],
  ['📊', 'Transparent', 'ROI', 'and accountable AI investments'],
  ['🌐', 'Sustainable', 'scale', 'to power thousands of use cases and agents'],
];

function RailCard({ icon, label, blurb, tone }) {
  return (
    <div className={`rounded-2xl p-4 ${tone}`}>
      <div className="text-xl">{icon}</div>
      <p className="mt-2 text-sm font-bold uppercase tracking-wide">{label}</p>
      <p className="mt-1 text-xs opacity-90">{blurb}</p>
    </div>
  );
}

export default function Overview() {
  return (
    <div className="space-y-8">
      {/* Hero */}
      <header className="text-center">
        <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">
          TokenOps <span className="text-brand-600">Framework</span>
        </h1>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-500 sm:text-base">
          Manage tokens as a strategic resource to scale AI with control, efficiency and impact.
        </p>
        <div className="mt-4 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-brand-200 bg-white px-4 py-2 text-xs font-semibold text-brand-700 shadow-sm">
          <span className="text-slate-400">END-TO-END LIFECYCLE:</span>
          {LIFECYCLE.map((s, i) => (
            <span key={s} className="flex items-center gap-2">
              <span className="uppercase">{s}</span>
              {i < LIFECYCLE.length - 1 && <span className="text-brand-300">→</span>}
            </span>
          ))}
        </div>
      </header>

      {/* Purpose + rails */}
      <div className="grid gap-4 lg:grid-cols-4">
        <RailCard tone="bg-brand-900 text-white" icon="🎯" label="Purpose"
          blurb="Maximize business value from AI through efficient, governed and transparent token management." />
        <RailCard tone="bg-brand-700 text-white" icon="🧱" label="Pillars"
          blurb="The five core capabilities of TokenOps — from measurement to value realization." />
        <RailCard tone="bg-brand-500 text-white" icon="⚙️" label="Enablers"
          blurb="Data, platform, people, policy and continuous improvement make TokenOps work." />
        <RailCard tone="bg-brand-400 text-white" icon="📈" label="Outcomes"
          blurb="The impact of mature TokenOps: lower spend, faster delivery, governed scale." />
      </div>

      {/* Pillars */}
      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-400">The 5 Pillars — the core capabilities</h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {PILLARS.map((p) => (
            <Link key={p.n} to={p.to}
              className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md">
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">{p.n}</span>
                <span className="text-2xl">{p.icon}</span>
              </div>
              <h3 className="mt-3 text-sm font-bold text-slate-900">{p.title}</h3>
              <ul className="mt-3 space-y-1.5">
                {p.points.map((pt) => (
                  <li key={pt} className="flex gap-2 text-xs text-slate-600">
                    <span className="mt-1 h-1 w-1 flex-none rounded-full bg-brand-400" />{pt}
                  </li>
                ))}
              </ul>
              <span className="mt-4 text-xs font-semibold text-brand-600 group-hover:underline">Open dashboard →</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Enablers */}
      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-400">Enablers — what makes TokenOps work</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {ENABLERS.map(([icon, label, blurb]) => (
            <div key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-xl">{icon}</div>
              <p className="mt-2 text-xs font-bold text-slate-800">{label}</p>
              <p className="mt-1 text-xs text-slate-500">{blurb}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Outcomes */}
      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-400">Outcomes — the impact of mature TokenOps</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {OUTCOMES.map(([icon, big, mid, blurb]) => (
            <div key={mid} className="rounded-xl border border-slate-200 bg-gradient-to-b from-brand-50 to-white p-4 shadow-sm">
              <div className="text-xl">{icon}</div>
              <p className="mt-2 text-lg font-extrabold text-brand-700">{big}</p>
              <p className="text-xs font-semibold text-slate-800">{mid}</p>
              <p className="mt-1 text-xs text-slate-500">{blurb}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer banner */}
      <div className="rounded-2xl bg-brand-900 px-6 py-5 text-center text-sm font-semibold text-white shadow">
        ⭐ TokenOps turns tokens into a managed resource — driving efficient, governed and impactful AI at scale.
      </div>
    </div>
  );
}
