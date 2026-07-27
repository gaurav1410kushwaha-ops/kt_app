import { NavLink, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { api } from '../api.js';

const NAV = [
  { to: '/', label: 'Framework', icon: '◎', hint: 'Overview' },
  { section: 'The 5 Pillars' },
  { to: '/visibility', label: 'Visibility & Measurement', icon: '📊', n: 1 },
  { to: '/optimization', label: 'Optimization & Efficiency', icon: '⚡', n: 2 },
  { to: '/routing', label: 'Routing & Model Strategy', icon: '🔀', n: 3 },
  { to: '/governance', label: 'Governance & Controls', icon: '🛡️', n: 4 },
  { to: '/chargeback', label: 'Chargeback & Value', icon: '🪙', n: 5 },
  { section: 'Tools' },
  { to: '/ingest', label: 'Send Usage (API demo)', icon: '⌁' },
];

function HealthDot() {
  const [ok, setOk] = useState(null);
  const [events, setEvents] = useState(0);
  useEffect(() => {
    let alive = true;
    const ping = () => api.health()
      .then((h) => { if (alive) { setOk(true); setEvents(h.events); } })
      .catch(() => alive && setOk(false));
    ping();
    const t = setInterval(ping, 15000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  return (
    <div className="flex items-center gap-2 text-xs text-brand-100">
      <span className={`h-2 w-2 rounded-full ${ok ? 'bg-emerald-400' : ok === false ? 'bg-rose-400' : 'bg-slate-400'}`} />
      {ok ? `API live · ${events.toLocaleString()} events` : ok === false ? 'API offline' : 'connecting…'}
    </div>
  );
}

export default function Layout({ children }) {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => { setOpen(false); }, [location.pathname]);

  return (
    <div className="min-h-screen lg:flex">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-30 w-72 transform bg-brand-900 text-white transition-transform lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-full flex-col">
          <div className="border-b border-white/10 px-6 py-5">
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-500 text-lg">🪙</span>
              <div>
                <p className="text-sm font-bold leading-tight">TokenOps</p>
                <p className="text-[11px] leading-tight text-brand-200">Framework Platform</p>
              </div>
            </div>
            <div className="mt-3"><HealthDot /></div>
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
            {NAV.map((item, i) =>
              item.section ? (
                <p key={i} className="px-3 pb-1 pt-4 text-[10px] font-semibold uppercase tracking-wider text-brand-300">
                  {item.section}
                </p>
              ) : (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition ${
                      isActive ? 'bg-white/15 font-semibold text-white' : 'text-brand-100 hover:bg-white/10'
                    }`
                  }
                >
                  <span className="grid h-6 w-6 place-items-center text-base">{item.icon}</span>
                  <span className="flex-1">{item.label}</span>
                  {item.n && (
                    <span className="grid h-5 w-5 place-items-center rounded-full bg-white/15 text-[10px] font-bold">
                      {item.n}
                    </span>
                  )}
                </NavLink>
              )
            )}
          </nav>

          <div className="border-t border-white/10 px-6 py-4 text-[11px] text-brand-300">
            Tokens as a managed resource — efficient, governed, impactful.
          </div>
        </div>
      </aside>

      {open && <div className="fixed inset-0 z-20 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}

      {/* Main */}
      <div className="flex-1">
        <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-slate-200 bg-white/80 px-4 py-3 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm">☰ Menu</button>
          <span className="font-semibold">TokenOps</span>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
