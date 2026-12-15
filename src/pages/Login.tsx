import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Lock, Sparkles } from 'lucide-react';
import { useStore } from '../lib/store';
import { isSupabaseConfigured } from '../lib/supabase';
import { Avatar } from '../components/ui';

const DEMO = [
  { id: 'm1', name: 'Ava Bennett', email: 'ava@flowcrm.io', role: 'Owner', note: 'Full access, billing, team' },
  { id: 'm2', name: 'Daniel Osei', email: 'daniel@flowcrm.io', role: 'Manager', note: 'No billing or deletes' },
  { id: 'm3', name: 'Priya Raman', email: 'priya@flowcrm.io', role: 'Sales rep', note: 'Customers and deals only' },
];

export default function Login() {
  const { signIn, signInDemo, data } = useStore();
  const [email, setEmail] = useState('ava@flowcrm.io');
  const [password, setPassword] = useState('flowcrm2026');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    const res = await signIn(email, password);
    setBusy(false);
    if (!res.ok) setError(res.error ?? 'Could not sign in.');
  }

  return (
    <div className="app-bg min-h-screen lg:grid lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between" style={{ background: 'linear-gradient(155deg,#081527 0%,#0b1f3d 55%,#122c55 100%)' }}>
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-[0.16]" />
        <div className="pointer-events-none absolute -right-24 top-16 h-[380px] w-[380px] rounded-full blur-3xl float-slow" style={{ background: 'radial-gradient(circle, rgba(47,107,255,0.4), transparent 65%)' }} />

        <div className="relative p-10">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ background: 'linear-gradient(140deg,#2f6bff,#1b3f9e)' }}>
              <svg width="21" height="21" viewBox="0 0 32 32" fill="none">
                <path d="M9 10h11a4 4 0 0 1 0 8H12" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
                <path d="M9 10v13" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
              </svg>
            </span>
            <span className="text-[17px] font-extrabold tracking-[0.16em] text-white" style={{ fontFamily: 'var(--font-display)' }}>
              FLOW<span style={{ color: '#5a94ff' }}>CRM</span>
            </span>
          </div>
        </div>

        <div className="relative px-10 pb-10">
          <p className="mb-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ background: 'rgba(79,140,255,0.16)', color: '#8ab4ff' }}>
            <Sparkles size={11} /> Flow AI included
          </p>
          <h1 className="max-w-lg text-[38px] font-bold leading-[1.1] tracking-tight text-white" style={{ fontFamily: 'var(--font-display)' }}>
            The CRM that tells you<br />what to do next.
          </h1>
          <p className="mt-4 max-w-md text-[13.5px] leading-relaxed text-[#a9bcd6]">
            Customers, pipeline, invoices and team activity in one place — with an AI assistant that drafts the follow-up
            before you have to ask.
          </p>

          <div className="mt-9 grid max-w-md grid-cols-3 gap-3">
            {[
              { k: '$1.4M', v: 'Pipeline tracked' },
              { k: '38%', v: 'Faster follow-up' },
              { k: '4.9/5', v: 'Team rating' },
            ].map((s) => (
              <div key={s.v} className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.055)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <p className="text-[18px] font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>{s.k}</p>
                <p className="mt-0.5 text-[10.5px] text-[#8fa6c4]">{s.v}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex items-center gap-3 rounded-xl p-3.5" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
            <Avatar name="Olivia Grant" color="#12b76a" size={34} />
            <div>
              <p className="text-[11.5px] leading-relaxed text-[#c2d0e4]">
                “We cut our follow-up time in half. Flow AI writes the email, we just hit send.”
              </p>
              <p className="mt-1 text-[10px] text-[#7d94b3]">Olivia Grant · VP Revenue, Northwind Analytics</p>
            </div>
          </div>
        </div>

        <p className="relative px-10 pb-8 text-[10.5px] text-[#6f88a8]">Designed &amp; Developed by Chiloni Mogbolu</p>
      </div>

      <div className="flex min-h-screen items-center justify-center px-5 py-10">
        <div className="w-full max-w-[400px]">
          <div className="mb-7 flex items-center gap-2.5 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: 'linear-gradient(140deg,#2f6bff,#1b3f9e)' }}>
              <svg width="19" height="19" viewBox="0 0 32 32" fill="none">
                <path d="M9 10h11a4 4 0 0 1 0 8H12" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
                <path d="M9 10v13" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
              </svg>
            </span>
            <span className="text-[15px] font-extrabold tracking-[0.14em] text-body" style={{ fontFamily: 'var(--font-display)' }}>
              FLOW<span style={{ color: 'var(--accent)' }}>CRM</span>
            </span>
          </div>

          <h2 className="text-[26px] font-bold tracking-tight text-body" style={{ fontFamily: 'var(--font-display)' }}>Welcome back</h2>
          <p className="mt-1.5 text-[13px] text-muted-ink">Sign in to your revenue workspace.</p>

          <form onSubmit={submit} className="mt-6 space-y-3.5">
            <label className="block">
              <span className="label">Work email</span>
              <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" required />
            </label>
            <label className="block">
              <span className="label">Password</span>
              <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
            </label>

            {error && (
              <div className="rounded-lg px-3 py-2 text-[11.5px]" style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444' }}>
                {error}
              </div>
            )}

            <button type="submit" disabled={busy} className="btn btn-primary w-full">
              {busy ? 'Signing in…' : 'Sign in'} {!busy && <ArrowRight size={15} />}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="divider flex-1" />
            <span className="text-[10px] uppercase tracking-wider text-muted-ink">or try a demo role</span>
            <div className="divider flex-1" />
          </div>

          <div className="space-y-2">
            {DEMO.filter((d) => data.members.some((m) => m.id === d.id)).map((d) => (
              <button
                key={d.id}
                onClick={() => signInDemo(d.id)}
                className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:-translate-y-0.5"
                style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
              >
                <Avatar name={d.name} color={data.members.find((m) => m.id === d.id)?.color} size={32} />
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-semibold text-body">{d.name} <span className="font-normal text-muted-ink">· {d.role}</span></p>
                  <p className="truncate text-[10.5px] text-muted-ink">{d.note}</p>
                </div>
                <ArrowRight size={14} className="text-muted-ink transition group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
              </button>
            ))}
          </div>

          <div className="mt-6 flex items-start gap-2 rounded-xl p-3" style={{ background: 'var(--card-2)', border: '1px solid var(--border)' }}>
            <Lock size={13} className="mt-0.5 shrink-0 text-muted-ink" />
            <p className="text-[10.5px] leading-relaxed text-muted-ink">
              {isSupabaseConfigured
                ? 'Supabase authentication is connected. Sign in with your workspace credentials.'
                : 'Demo mode: the workspace is seeded locally in your browser. Connect Supabase with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY for real accounts, and add AI_API_KEY on the server for live Flow AI.'}
            </p>
          </div>

          <p className="mt-6 flex items-center justify-center gap-1.5 text-[10.5px] text-muted-ink">
            <CheckCircle2 size={11} /> Role-based access control is enabled · Designed by Chiloni Mogbolu
          </p>
        </div>
      </div>
    </div>
  );
}
