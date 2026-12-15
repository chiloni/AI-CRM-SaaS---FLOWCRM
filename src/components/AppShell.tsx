import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity, Bell, Bot, Briefcase, ChevronDown, CreditCard, LayoutDashboard, LogOut,
  Menu, Receipt, Search, Settings, Sparkles, Sun, Moon, Users, UsersRound, Wallet, X, Zap,
} from 'lucide-react';
import { useStore } from '../lib/store';
import { Avatar } from './ui';
import { PLANS, clsx, money, timeAgo } from '../lib/utils';

const NAV = [
  {
    group: 'Workspace',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/customers', label: 'Customers', icon: Users },
      { to: '/pipeline', label: 'Sales pipeline', icon: Briefcase },
      { to: '/ai', label: 'Flow AI', icon: Bot, badge: 'AI' },
    ],
  },
  {
    group: 'Finance',
    items: [
      { to: '/invoices', label: 'Invoices', icon: Receipt },
      { to: '/expenses', label: 'Expenses', icon: Wallet },
    ],
  },
  {
    group: 'Operations',
    items: [
      { to: '/team', label: 'Team', icon: UsersRound },
      { to: '/automations', label: 'Automations', icon: Zap },
      { to: '/billing', label: 'Billing', icon: CreditCard },
    ],
  },
];

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/dashboard" className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: 'linear-gradient(140deg,#2f6bff,#1b3f9e)', boxShadow: '0 8px 20px -10px #2f6bff' }}>
        <svg width="19" height="19" viewBox="0 0 32 32" fill="none">
          <path d="M9 10h11a4 4 0 0 1 0 8H12" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
          <path d="M9 10v13" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </span>
      {!compact && (
        <span className="text-[15px] font-extrabold tracking-[0.14em] text-white" style={{ fontFamily: 'var(--font-display)' }}>
          FLOW<span style={{ color: '#5a94ff' }}>CRM</span>
        </span>
      )}
    </Link>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { data, user, usage, limits, signOut } = useStore();
  const plan = PLANS[data.subscription.plan];
  const creditsPct = Math.min(100, (usage.aiCredits / limits.aiCredits) * 100);

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center px-5">
        <Logo />
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-3">
        {NAV.map((section) => (
          <div key={section.group}>
            <p className="mb-1.5 px-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#5b7495]">{section.group}</p>
            <div className="space-y-0.5">
              {section.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onNavigate}
                  className={({ isActive }) => clsx('nav-link', isActive && 'active')}
                >
                  <item.icon size={16.5} strokeWidth={1.9} />
                  <span className="flex-1">{item.label}</span>
                  {item.badge && (
                    <span className="rounded px-1.5 py-0.5 text-[9px] font-bold tracking-wider" style={{ background: 'rgba(79,140,255,0.2)', color: '#8ab4ff' }}>
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="mx-3 mb-3 rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.045)', border: '1px solid rgba(255,255,255,0.07)' }}>
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-white">{plan.name} plan</span>
          <Link to="/billing" className="text-[10px] font-semibold" style={{ color: '#8ab4ff' }} onClick={onNavigate}>Manage</Link>
        </div>
        <div className="mt-2 h-1 w-full overflow-hidden rounded-full" style={{ background: 'rgba(255,255,255,0.12)' }}>
          <div className="h-full rounded-full" style={{ width: `${creditsPct}%`, background: creditsPct > 85 ? '#f59e0b' : '#5a94ff' }} />
        </div>
        <p className="mt-1.5 text-[10px] text-[#8fa6c4]">{limits.aiCredits - usage.aiCredits} AI credits left</p>
      </div>

      <div className="border-t px-3 py-3" style={{ borderColor: 'rgba(255,255,255,0.07)' }}>
        <div className="flex items-center gap-2.5">
          <Avatar name={user?.name ?? 'User'} color={user?.color} size={32} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-semibold text-white">{user?.name}</p>
            <p className="truncate text-[10px] capitalize text-[#8fa6c4]">{user?.role} · {user?.title}</p>
          </div>
          <button onClick={signOut} title="Sign out" className="rounded-lg p-1.5 text-[#8fa6c4] transition hover:bg-white/10 hover:text-white">
            <LogOut size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

function GlobalSearch() {
  const { data } = useStore();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return { customers: [], deals: [] };
    return {
      customers: data.customers.filter((c) => `${c.name} ${c.company} ${c.email}`.toLowerCase().includes(term)).slice(0, 4),
      deals: data.deals.filter((d) => d.title.toLowerCase().includes(term)).slice(0, 3),
    };
  }, [q, data.customers, data.deals]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  return (
    <div className="relative hidden md:block" ref={ref}>
      <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-ink" />
      <input
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        placeholder="Search customers, deals…"
        className="input h-9 w-[240px] pl-8 lg:w-[300px]"
      />
      {open && q.trim() && (
        <div className="animate-pop absolute left-0 right-0 top-11 z-40 overflow-hidden rounded-xl shadow-xl" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          {results.customers.length === 0 && results.deals.length === 0 && (
            <p className="px-3 py-3 text-xs text-muted-ink">No matches for “{q}”.</p>
          )}
          {results.customers.length > 0 && (
            <div className="py-1">
              <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-ink">Customers</p>
              {results.customers.map((c) => (
                <button
                  key={c.id}
                  onClick={() => { navigate(`/customers/${c.id}`); setOpen(false); setQ(''); }}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs hover:bg-[var(--card-2)]"
                >
                  <Avatar name={c.name} size={24} />
                  <span className="flex-1 truncate text-body">{c.name} <span className="text-muted-ink">· {c.company}</span></span>
                </button>
              ))}
            </div>
          )}
          {results.deals.length > 0 && (
            <div className="border-t py-1" style={{ borderColor: 'var(--border)' }}>
              <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-ink">Deals</p>
              {results.deals.map((d) => (
                <button
                  key={d.id}
                  onClick={() => { navigate('/pipeline'); setOpen(false); setQ(''); }}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs hover:bg-[var(--card-2)]"
                >
                  <Briefcase size={13} className="text-muted-ink" />
                  <span className="flex-1 truncate text-body">{d.title}</span>
                  <span className="text-muted-ink">{money(d.value)}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Notifications() {
  const { data } = useStore();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const unread = data.activities.slice(0, 5);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((v) => !v)} className="btn btn-ghost btn-icon relative" aria-label="Notifications">
        <Bell size={16} />
        <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full pulse-dot" style={{ background: '#4f8cff' }} />
      </button>
      {open && (
        <div className="animate-pop absolute right-0 top-11 z-40 w-[320px] overflow-hidden rounded-xl shadow-xl" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          <div className="flex items-center justify-between border-b px-4 py-2.5" style={{ borderColor: 'var(--border)' }}>
            <p className="text-xs font-semibold text-body">Activity</p>
            <Link to="/dashboard" onClick={() => setOpen(false)} className="text-[10px] font-semibold" style={{ color: 'var(--accent)' }}>View all</Link>
          </div>
          <div className="max-h-[320px] overflow-y-auto">
            {unread.map((a) => {
              const actor = data.members.find((m) => m.id === a.actorId);
              return (
                <div key={a.id} className="flex gap-2.5 border-b px-4 py-2.5 last:border-0" style={{ borderColor: 'var(--border)' }}>
                  <Avatar name={actor?.name ?? 'System'} color={actor?.color} size={26} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11.5px] leading-snug text-soft">
                      <span className="font-semibold text-body">{actor?.name.split(' ')[0] ?? 'System'}</span> {a.message}
                    </p>
                    <p className="mt-0.5 text-[10px] text-muted-ink">{timeAgo(a.at)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { theme, toggleTheme, user, signOut, data } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  return (
    <div className="app-bg flex min-h-screen">
      {/* desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 lg:block" style={{ background: 'var(--sidebar)', borderRight: '1px solid rgba(255,255,255,0.06)' }}>
        <SidebarContent />
      </aside>

      {/* mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <aside className="animate-pop absolute left-0 top-0 h-full w-[268px]" style={{ background: 'var(--sidebar)' }}>
            <button onClick={() => setMobileOpen(false)} className="absolute right-3 top-4 rounded-lg p-1.5 text-[#8fa6c4] hover:text-white" aria-label="Close menu">
              <X size={16} />
            </button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 px-4 backdrop-blur-xl sm:px-6" style={{ background: 'color-mix(in srgb, var(--bg) 82%, transparent)', borderBottom: '1px solid var(--border)' }}>
          <button onClick={() => setMobileOpen(true)} className="btn btn-ghost btn-icon lg:hidden" aria-label="Open menu">
            <Menu size={17} />
          </button>
          <GlobalSearch />
          <div className="ml-auto flex items-center gap-2">
            <Link to="/ai" className="chip hidden sm:inline-flex" style={{ color: 'var(--accent)', borderColor: 'var(--accent-soft)', background: 'var(--accent-soft)' }}>
              <Sparkles size={11} /> Flow AI
              <span className="opacity-70">{data.aiUsage.creditsUsed}/{PLANS[data.subscription.plan].limits.aiCredits}</span>
            </Link>
            <button onClick={toggleTheme} className="btn btn-ghost btn-icon" aria-label="Toggle theme">
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <Notifications />
            <div className="relative">
              <button onClick={() => setMenuOpen((v) => !v)} className="flex items-center gap-1.5 rounded-lg py-1 pl-1 pr-1.5 transition hover:bg-[var(--card-3)]">
                <Avatar name={user?.name ?? 'User'} color={user?.color} size={28} />
                <ChevronDown size={13} className="text-muted-ink" />
              </button>
              {menuOpen && (
                <div className="animate-pop absolute right-0 top-11 z-40 w-[220px] overflow-hidden rounded-xl shadow-xl" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
                  <div className="border-b px-4 py-3" style={{ borderColor: 'var(--border)' }}>
                    <p className="truncate text-xs font-semibold text-body">{user?.name}</p>
                    <p className="truncate text-[10.5px] text-muted-ink">{user?.email}</p>
                    <span className="chip mt-1.5 capitalize">{user?.role}</span>
                  </div>
                  <Link to="/settings" className="flex items-center gap-2 px-4 py-2.5 text-xs text-soft hover:bg-[var(--card-2)]">
                    <Settings size={13} /> Workspace settings
                  </Link>
                  <Link to="/billing" className="flex items-center gap-2 px-4 py-2.5 text-xs text-soft hover:bg-[var(--card-2)]">
                    <CreditCard size={13} /> Billing & plans
                  </Link>
                  <button onClick={signOut} className="flex w-full items-center gap-2 border-t px-4 py-2.5 text-left text-xs text-soft hover:bg-[var(--card-2)]" style={{ borderColor: 'var(--border)' }}>
                    <LogOut size={13} /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1500px] flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>

        <footer className="px-4 pb-6 text-center text-[10.5px] text-muted-ink sm:px-6">
          FLOWCRM · Designed &amp; Developed by Chiloni Mogbolu
        </footer>
      </div>
    </div>
  );
}
