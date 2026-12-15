import React, { useEffect, useState } from 'react';
import { Database, KeyRound, Moon, RotateCcw, Sun, Trash2 } from 'lucide-react';
import { useStore } from '../lib/store';
import { isSupabaseConfigured } from '../lib/supabase';
import { Badge, Card, Field, PageHeader, SectionTitle } from '../components/ui';
import { PERMISSIONS, ROLE_LABEL, type Permission } from '../lib/utils';
import type { Role } from '../lib/types';

export default function Settings() {
  const { data, user, updateSettings, resetDemo, toggleTheme, theme, toast, can } = useStore();
  const [company, setCompany] = useState(data.settings.company);
  const [currency, setCurrency] = useState(data.settings.currency);
  const [timezone, setTimezone] = useState(data.settings.timezone);
  const [aiStatus, setAiStatus] = useState<{ configured: boolean; model?: string } | null>(null);

  useEffect(() => {
    fetch('/api/health').then((r) => r.json()).then((b) => setAiStatus({ configured: b.ai, model: b.model })).catch(() => setAiStatus({ configured: false }));
  }, []);

  return (
    <div className="animate-fade-up">
      <PageHeader title="Workspace settings" subtitle="Company details, security and data." />

      <div className="grid gap-3 lg:grid-cols-[1fr_340px]">
        <div className="space-y-3">
          <Card>
            <SectionTitle title="Company profile" />
            <div className="space-y-3.5 px-5 pb-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Workspace name"><input className="input" value={company} onChange={(e) => setCompany(e.target.value)} /></Field>
                <Field label="Currency">
                  <select className="select" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                    {['USD', 'EUR', 'GBP', 'CAD'].map((c) => <option key={c}>{c}</option>)}
                  </select>
                </Field>
                <Field label="Timezone">
                  <select className="select" value={timezone} onChange={(e) => setTimezone(e.target.value)}>
                    {['America/Los_Angeles', 'America/New_York', 'Europe/London', 'Europe/Berlin', 'Africa/Lagos', 'Asia/Singapore'].map((t) => <option key={t}>{t}</option>)}
                  </select>
                </Field>
                <Field label="Signed in as"><input className="input" value={user?.email ?? ''} disabled /></Field>
              </div>
              <div className="flex justify-end">
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    updateSettings({ company: company.trim() || 'FlowCRM Inc.', currency, timezone });
                    toast('Workspace settings saved.');
                  }}
                >
                  Save changes
                </button>
              </div>
            </div>
          </Card>

          <Card>
            <SectionTitle title="Appearance" />
            <div className="grid gap-3 px-5 pb-5 sm:grid-cols-2">
              {[
                { id: 'dark' as const, label: 'Deep navy (dark)', icon: <Moon size={14} /> },
                { id: 'light' as const, label: 'Clean white (light)', icon: <Sun size={14} /> },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => { if (theme !== t.id) toggleTheme(); }}
                  className="flex items-center gap-3 rounded-xl p-3 text-left transition"
                  style={{ background: 'var(--card-2)', border: `1px solid ${theme === t.id ? 'var(--accent)' : 'var(--border)'}` }}
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: theme === t.id ? 'var(--accent)' : 'var(--card-3)', color: theme === t.id ? '#fff' : 'var(--muted)' }}>
                    {t.icon}
                  </span>
                  <span className="flex-1 text-[11.5px] font-medium text-body">{t.label}</span>
                  {theme === t.id && <Badge tone={{ color: 'var(--accent)', bg: 'var(--accent-soft)' }}>Active</Badge>}
                </button>
              ))}
            </div>
          </Card>

          <Card>
            <SectionTitle title="Role permissions" action={<Badge>{ROLE_LABEL[user?.role ?? 'rep']}</Badge>} />
            <div className="overflow-x-auto px-2 pb-3">
              <table className="w-full min-w-[560px] text-left">
                <thead>
                  <tr>
                    <th className="table-head px-3 py-2">Permission</th>
                    {(Object.keys(PERMISSIONS) as Role[]).map((r) => (
                      <th key={r} className="table-head px-3 py-2 text-center">{ROLE_LABEL[r]}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[...PERMISSIONS.owner].map((perm) => (
                    <tr key={perm} className="border-t" style={{ borderColor: 'var(--border)' }}>
                      <td className="px-3 py-1.5 text-[11px] text-soft">{perm}</td>
                      {(Object.keys(PERMISSIONS) as Role[]).map((r) => (
                        <td key={r} className="px-3 py-1.5 text-center text-[11px]" style={{ color: PERMISSIONS[r].includes(perm) ? '#12b76a' : 'var(--muted)' }}>
                          {PERMISSIONS[r].includes(perm) ? '✓' : '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        <div className="space-y-3">
          <Card>
            <SectionTitle title="Connections" action={<KeyRound size={13} className="text-muted-ink" />} />
            <div className="space-y-2.5 px-5 pb-5">
              {[
                { name: 'Supabase auth + Postgres', ok: isSupabaseConfigured, okText: 'Connected', noText: 'Demo mode (local data)' },
                { name: 'Flow AI provider', ok: !!aiStatus?.configured, okText: aiStatus?.model ?? 'Connected', noText: 'Add AI_API_KEY' },
              ].map((c) => (
                <div key={c.name} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5" style={{ background: 'var(--card-2)', border: '1px solid var(--border)' }}>
                  <Database size={13} className="text-muted-ink" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11.5px] font-medium text-body">{c.name}</p>
                    <p className="text-[10px] text-muted-ink">{c.ok ? c.okText : c.noText}</p>
                  </div>
                  <Badge tone={c.ok ? { color: '#12b76a', bg: 'rgba(18,183,106,0.12)' } : { color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' }}>
                    {c.ok ? 'live' : 'off'}
                  </Badge>
                </div>
              ))}
              <p className="text-[10px] leading-relaxed text-muted-ink">
                Server keys stay in server environment variables. The browser only sees Supabase public keys, and row level
                security limits every query to your workspace.
              </p>
            </div>
          </Card>

          {can('billing.manage') && (
            <Card className="p-5" style={{ borderColor: 'rgba(239,68,68,0.3)' }}>
              <div className="flex items-center gap-2">
                <RotateCcw size={13} style={{ color: '#ef4444' }} />
                <p className="text-[12px] font-semibold text-body">Danger zone</p>
              </div>
              <p className="mt-1 text-[10.5px] leading-relaxed text-muted-ink">
                Reset the workspace to the original demonstration data. All local changes are removed.
              </p>
              <button
                className="btn btn-danger btn-sm mt-3 w-full"
                onClick={() => { if (confirm('Reset the demo workspace? All changes will be lost.')) resetDemo(); }}
              >
                <Trash2 size={12} /> Reset demo data
              </button>
            </Card>
          )}

          <Card className="p-4 text-center">
            <p className="text-[10.5px] leading-relaxed text-muted-ink">
              FLOWCRM v1.0<br />Designed &amp; Developed by <span className="font-semibold text-body">Chiloni Mogbolu</span>
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
