import React, { useMemo, useState } from 'react';
import { Crown, Mail, Plus, ShieldCheck, Trash2, UserPlus, UsersRound } from 'lucide-react';
import { useStore } from '../lib/store';
import { metrics } from '../lib/metrics';
import { Avatar, Badge, Card, Field, Modal, PageHeader, Progress, SectionTitle, Stat, Tabs } from '../components/ui';
import { HorizontalBars } from '../components/charts';
import { PERMISSIONS, PLANS, ROLE_LABEL, compactMoney, money, statusTone, timeAgo } from '../lib/utils';
import type { Role } from '../lib/types';

export default function Team() {
  const { data, user, can, inviteMember, updateMemberRole, removeMember, toast } = useStore();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [tab, setTab] = useState<'team' | 'activity'>('team');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('rep');
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');
  const m = useMemo(() => metrics(data), [data]);
  const seats = PLANS[data.subscription.plan].limits.seats;

  function submitInvite() {
    setError('');
    if (!name.trim() || !email.trim()) return setError('Name and email are required.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Enter a valid email address.');
    const res = inviteMember({ name: name.trim(), email: email.trim(), role, title: title.trim() });
    if (!res.ok) return setError(res.error ?? 'Could not send the invite.');
    toast(`Invite sent to ${email.trim()}.`, 'success');
    setInviteOpen(false);
    setName(''); setEmail(''); setTitle(''); setRole('rep');
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Team"
        subtitle="Invite teammates, set roles and see who is moving the needle."
        actions={
          can('team.manage') && (
            <button className="btn btn-primary" onClick={() => setInviteOpen(true)}><UserPlus size={15} /> Invite teammate</button>
          )
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Team members" value={data.members.length} sub={`${seats} seats on ${PLANS[data.subscription.plan].name}`} icon={<UsersRound size={15} />} />
        <Stat label="Pending invites" value={data.members.filter((x) => x.status === 'invited').length} sub="awaiting acceptance" icon={<Mail size={15} />} tone="#f59e0b" />
        <Stat label="Team pipeline" value={compactMoney(m.pipelineValue)} sub={`${m.openDealCount} open deals`} icon={<Crown size={15} />} tone="#a855f7" />
        <Stat label="Closed won" value={compactMoney(m.wonValue)} sub={`${Math.round(m.winRate)}% win rate`} icon={<ShieldCheck size={15} />} tone="#12b76a" />
      </div>

      <div className="mt-3 flex items-center justify-between">
        <Tabs value={tab} onChange={setTab} tabs={[{ id: 'team', label: 'Members' }, { id: 'activity', label: 'Activity history', count: data.activities.length }]} />
      </div>

      {tab === 'team' ? (
        <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_320px]">
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left">
                <thead>
                  <tr style={{ background: 'var(--card-2)' }}>
                    {['Member', 'Role', 'Open deals', 'Won', 'Customers', ''].map((h) => (
                      <th key={h} className="table-head px-4 py-2.5">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.members.map((mem) => {
                    const perf = m.team.find((t) => t.member.id === mem.id);
                    return (
                      <tr key={mem.id} className="border-t" style={{ borderColor: 'var(--border)' }}>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2.5">
                            <Avatar name={mem.name} color={mem.color} size={32} />
                            <div className="min-w-0">
                              <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-body">
                                {mem.name}
                                {mem.id === user?.id && <span className="chip" style={{ padding: '0 4px', fontSize: 9 }}>you</span>}
                              </p>
                              <p className="truncate text-[10.5px] text-muted-ink">{mem.email} · {mem.title}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          {mem.role === 'owner' || !can('team.manage') ? (
                            <Badge tone={mem.role === 'owner' ? { color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' } : undefined}>{ROLE_LABEL[mem.role]}</Badge>
                          ) : (
                            <select
                              className="select h-8 w-auto py-0 text-[11px]"
                              value={mem.role}
                              onChange={(e) => {
                                const res = updateMemberRole(mem.id, e.target.value as Role);
                                toast(res.ok ? `${mem.name} is now ${ROLE_LABEL[e.target.value as Role]}.` : res.error ?? 'Failed', res.ok ? 'success' : 'error');
                              }}
                            >
                              {(Object.keys(ROLE_LABEL) as Role[]).filter((r) => r !== 'owner').map((r) => (
                                <option key={r} value={r}>{ROLE_LABEL[r]}</option>
                              ))}
                            </select>
                          )}
                          <div className="mt-1"><Badge tone={statusTone(mem.status)}>{mem.status}</Badge></div>
                        </td>
                        <td className="px-4 py-2.5 text-[12px] text-soft">{perf?.openDeals ?? 0}<span className="ml-1 text-[10px] text-muted-ink">{compactMoney(perf?.pipeline ?? 0)}</span></td>
                        <td className="px-4 py-2.5 text-[12px] font-semibold text-body">{compactMoney(perf?.wonValue ?? 0)}<span className="ml-1 text-[10px] font-normal text-muted-ink">{perf?.wonDeals ?? 0} deals</span></td>
                        <td className="px-4 py-2.5 text-[12px] text-soft">{perf?.customers ?? 0}</td>
                        <td className="px-4 py-2.5">
                          {can('team.manage') && mem.role !== 'owner' && mem.id !== user?.id && (
                            <button
                              className="btn btn-ghost btn-icon"
                              title="Remove from workspace"
                              onClick={() => {
                                if (!confirm(`Remove ${mem.name} from the workspace?`)) return;
                                const res = removeMember(mem.id);
                                toast(res.ok ? `${mem.name} removed.` : res.error ?? 'Failed', res.ok ? 'info' : 'error');
                              }}
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="border-t px-4 py-3" style={{ borderColor: 'var(--border)' }}>
              <div className="flex items-center justify-between text-[10.5px] text-muted-ink">
                <span>{data.members.length} of {seats} seats used</span>
                <span>{Math.round((data.members.length / seats) * 100)}%</span>
              </div>
              <div className="mt-1.5"><Progress value={data.members.length} max={seats} /></div>
            </div>
          </Card>

          <div className="space-y-3">
            <Card>
              <SectionTitle title="Performance by revenue" action={<Crown size={13} className="text-muted-ink" />} />
              <div className="px-5 pb-4">
                <HorizontalBars
                  rows={m.team.filter((t) => t.member.status === 'active').map((t) => ({
                    label: t.member.name,
                    value: t.wonValue + t.pipeline,
                    color: t.member.color,
                    hint: `${t.wonDeals} won · ${money(t.pipeline)} open`,
                  }))}
                />
              </div>
            </Card>
            <Card>
              <SectionTitle title="Roles & permissions" action={<ShieldCheck size={13} className="text-muted-ink" />} />
              <div className="px-5 pb-4">
                <p className="mb-2 text-[10.5px] leading-relaxed text-muted-ink">Permissions are enforced in the UI and in the database row-level security policies.</p>
                <div className="space-y-2">
                  {(Object.keys(PERMISSIONS) as Role[]).map((r) => (
                    <div key={r}>
                      <p className="text-[10.5px] font-semibold capitalize text-body">{ROLE_LABEL[r]}</p>
                      <p className="text-[10px] leading-snug text-muted-ink">{PERMISSIONS[r].join(' · ')}</p>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>
        </div>
      ) : (
        <Card className="mt-3">
          <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {data.activities.map((a) => {
              const actor = data.members.find((x) => x.id === a.actorId);
              return (
                <div key={a.id} className="flex items-start gap-3 px-4 py-2.5">
                  <Avatar name={actor?.name ?? 'System'} color={actor?.color} size={28} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11.5px] leading-snug text-soft"><span className="font-semibold text-body">{actor?.name}</span> {a.message}</p>
                    <p className="mt-0.5 text-[10px] text-muted-ink">{timeAgo(a.at)}</p>
                  </div>
                  <Badge>{a.kind}</Badge>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite teammate"
        subtitle={`Your plan includes ${seats} seats.`}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setInviteOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={submitInvite}><Plus size={14} /> Send invite</button>
          </>
        }
      >
        <div className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Full name"><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Jordan Blake" /></Field>
            <Field label="Work email"><input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="jordan@company.com" /></Field>
            <Field label="Role">
              <select className="select" value={role} onChange={(e) => setRole(e.target.value as Role)}>
                <option value="rep">Sales rep</option>
                <option value="manager">Manager</option>
                <option value="admin">Admin</option>
              </select>
            </Field>
            <Field label="Job title"><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Account Executive" /></Field>
          </div>
          <div className="rounded-xl p-3 text-[10.5px] leading-relaxed" style={{ background: 'var(--card-2)' }}>
            <p className="font-semibold text-body">{ROLE_LABEL[role]} can:</p>
            <p className="mt-0.5 text-muted-ink">{PERMISSIONS[role].join(' · ')}</p>
          </div>
          {error && <div className="rounded-lg px-3 py-2 text-[11.5px]" style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444' }}>{error}</div>}
        </div>
      </Modal>
    </div>
  );
}
