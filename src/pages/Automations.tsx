import React, { useState } from 'react';
import { ArrowRight, Play, Plus, Trash2, Zap } from 'lucide-react';
import { useStore } from '../lib/store';
import { Badge, Card, Field, Modal, PageHeader, Progress } from '../components/ui';
import { AUTOMATION_TRIGGERS, PLANS, timeAgo } from '../lib/utils';
import type { Automation } from '../lib/types';

export default function Automations() {
  const { data, can, addAutomation, toggleAutomation, deleteAutomation, toast, logActivity } = useStore();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [trigger, setTrigger] = useState<Automation['trigger']>('lead-created');
  const [action, setAction] = useState('');
  const [error, setError] = useState('');
  const limit = PLANS[data.subscription.plan].limits.automations;
  const active = data.automations.filter((a) => a.enabled).length;

  const submit = () => {
    setError('');
    if (!name.trim() || !action.trim()) return setError('Give the workflow a name and an action.');
    const res = addAutomation({ name: name.trim(), trigger, action: action.trim() });
    if (!res.ok) return setError(res.error ?? 'Could not create the workflow.');
    toast('Workflow created and switched on.');
    setOpen(false);
    setName(''); setAction('');
  };

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Automations"
        subtitle="Workflows that watch the CRM and act without you."
        actions={
          can('automations.manage') && (
            <button className="btn btn-primary" onClick={() => setOpen(true)}><Plus size={15} /> New workflow</button>
          )
        }
      />

      <Card className="mb-3 flex flex-wrap items-center gap-4 p-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ background: 'var(--accent)', color: '#fff' }}>
          <Zap size={18} />
        </div>
        <div className="min-w-[180px] flex-1">
          <p className="text-[12.5px] font-semibold text-body">{active} workflows running</p>
          <p className="text-[10.5px] text-muted-ink">{data.automations.reduce((s, a) => s + a.runs, 0)} total runs · last activity {timeAgo(data.automations.map((a) => a.lastRunAt).filter(Boolean).sort().reverse()[0] ?? new Date().toISOString())}</p>
        </div>
        <div className="w-full max-w-[220px]">
          <div className="mb-1 flex justify-between text-[10px] text-muted-ink"><span>Workflow slots</span><span>{data.automations.length} / {limit}</span></div>
          <Progress value={data.automations.length} max={limit} />
        </div>
      </Card>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {data.automations.map((a) => {
          const triggerDef = AUTOMATION_TRIGGERS.find((t) => t.id === a.trigger);
          return (
            <Card key={a.id} className="flex flex-col p-4">
              <div className="flex items-start gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg" style={{ background: a.enabled ? 'var(--accent-soft)' : 'var(--card-3)', color: a.enabled ? 'var(--accent)' : 'var(--muted)' }}>
                  <Zap size={14} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-semibold text-body">{a.name}</p>
                  <p className="text-[10px] text-muted-ink">{triggerDef?.label ?? a.trigger}</p>
                </div>
                <button
                  onClick={() => {
                    if (!can('automations.manage')) return toast('Your role cannot change workflows.', 'error');
                    toggleAutomation(a.id);
                    toast(`${a.name} ${a.enabled ? 'paused' : 'enabled'}.`, 'info');
                  }}
                  className="relative h-5 w-9 shrink-0 rounded-full transition"
                  style={{ background: a.enabled ? 'var(--accent)' : 'var(--card-3)' }}
                  aria-label="Toggle workflow"
                >
                  <span className="absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all" style={{ left: a.enabled ? 18 : 2 }} />
                </button>
              </div>

              <div className="mt-3 flex items-center gap-1.5 text-[10px]">
                <Badge>When</Badge>
                <span className="flex-1 truncate text-muted-ink">{triggerDef?.hint}</span>
              </div>
              <div className="mt-1.5 flex items-start gap-1.5 text-[10px]">
                <ArrowRight size={10} className="mt-0.5 shrink-0 text-muted-ink" />
                <p className="flex-1 leading-snug text-soft">{a.action}</p>
              </div>

              <div className="mt-3 flex items-center justify-between border-t pt-2.5" style={{ borderColor: 'var(--border)' }}>
                <p className="text-[10px] text-muted-ink">{a.runs} runs · {a.lastRunAt ? timeAgo(a.lastRunAt) : 'never run'}</p>
                <div className="flex items-center gap-1">
                  <button
                    className="btn btn-ghost btn-icon"
                    title="Test workflow"
                    onClick={() => {
                      logActivity('automation', `tested workflow "${a.name}"`);
                      toast(`Test run queued for ${a.name}.`, 'info');
                    }}
                  >
                    <Play size={12} />
                  </button>
                  {can('automations.manage') && (
                    <button
                      className="btn btn-ghost btn-icon"
                      title="Delete workflow"
                      onClick={() => {
                        if (!confirm(`Delete workflow "${a.name}"?`)) return;
                        deleteAutomation(a.id);
                        toast('Workflow deleted.', 'info');
                      }}
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New workflow"
        subtitle="Pick a trigger and describe the action."
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={submit}>Create workflow</button>
          </>
        }
      >
        <div className="space-y-3.5">
          <Field label="Workflow name"><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="VIP lead alert" /></Field>
          <Field label="Trigger" hint={AUTOMATION_TRIGGERS.find((t) => t.id === trigger)?.hint}>
            <select className="select" value={trigger} onChange={(e) => setTrigger(e.target.value as Automation['trigger'])}>
              {AUTOMATION_TRIGGERS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
          </Field>
          <Field label="Then do this">
            <textarea className="textarea min-h-[80px]" value={action} onChange={(e) => setAction(e.target.value)} placeholder="Notify the owner in-app and create a follow-up task for tomorrow." />
          </Field>
          {error && <div className="rounded-lg px-3 py-2 text-[11.5px]" style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444' }}>{error}</div>}
        </div>
      </Modal>
    </div>
  );
}
