import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Trash2 } from 'lucide-react';
import { useStore } from '../lib/store';
import { Avatar, Field, Modal, Progress } from './ui';
import { STAGES, dateShort, dateTime, money, stageMeta } from '../lib/utils';
import type { Deal, Stage } from '../lib/types';

const today = () => new Date().toISOString().slice(0, 10);

export function DealForm({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, addDeal, toast } = useStore();
  const [form, setForm] = useState({
    title: '', customerId: data.customers[0]?.id ?? '', ownerId: data.members[0]?.id ?? 'm1',
    value: '', deadline: today(), stage: 'new' as Stage, notes: '',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setForm({
      title: '', customerId: data.customers[0]?.id ?? '', ownerId: data.members[0]?.id ?? 'm1',
      value: '', deadline: today(), stage: 'new', notes: '',
    });
  }, [open, data.customers, data.members]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) return setError('Give the deal a title.');
    if (!form.customerId) return setError('Choose a customer.');
    const value = Number(form.value);
    if (!value || value <= 0) return setError('Enter a deal value above zero.');
    addDeal({
      title: form.title.trim(),
      customerId: form.customerId,
      ownerId: form.ownerId,
      value,
      deadline: new Date(form.deadline).toISOString(),
      stage: form.stage,
      notes: form.notes,
    });
    toast('Deal added to the pipeline.');
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New deal"
      subtitle="Add an opportunity and assign it to a rep."
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" form="deal-form" type="submit">Create deal</button>
        </>
      }
    >
      <form id="deal-form" onSubmit={submit} className="space-y-3.5">
        <Field label="Deal title *">
          <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Northwind — 40 seat expansion" autoFocus />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Customer">
            <select className="select" value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })}>
              {data.customers.map((c) => <option key={c.id} value={c.id}>{c.company} — {c.name}</option>)}
            </select>
          </Field>
          <Field label="Owner">
            <select className="select" value={form.ownerId} onChange={(e) => setForm({ ...form, ownerId: e.target.value })}>
              {data.members.filter((m) => m.status === 'active').map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </Field>
          <Field label="Value (USD) *">
            <input className="input" type="number" min="0" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} placeholder="24000" />
          </Field>
          <Field label="Close date">
            <input className="input" type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
          </Field>
        </div>
        <Field label="Stage">
          <select className="select" value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value as Stage })}>
            {STAGES.filter((s) => s.id !== 'lost').map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </Field>
        <Field label="Notes">
          <textarea className="textarea min-h-[70px]" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Context, next step, blockers…" />
        </Field>
        {error && <div className="rounded-lg px-3 py-2 text-[11.5px]" style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444' }}>{error}</div>}
      </form>
    </Modal>
  );
}

export function DealDetail({ deal, onClose }: { deal: Deal | null; onClose: () => void }) {
  const { data, updateDeal, moveDeal, deleteDeal, toast, can } = useStore();
  const [notes, setNotes] = useState('');
  const [value, setValue] = useState('');
  const [prob, setProb] = useState(0);

  useEffect(() => {
    if (!deal) return;
    setNotes(deal.notes);
    setValue(String(deal.value));
    setProb(deal.probability);
  }, [deal]);

  if (!deal) return null;
  const customer = data.customers.find((c) => c.id === deal.customerId);
  const owner = data.members.find((m) => m.id === deal.ownerId);
  const sm = stageMeta(deal.stage);
  const overdue = new Date(deal.deadline).getTime() < Date.now() && !['won', 'lost'].includes(deal.stage);

  return (
    <Modal
      open={!!deal}
      onClose={onClose}
      width={620}
      title={deal.title}
      subtitle={`${customer?.company ?? 'Customer'} · ${money(deal.value)} · closes ${dateShort(deal.deadline)}${overdue ? ' (overdue)' : ''}`}
      footer={
        <>
          {can('deals.edit') && (
            <button
              className="btn btn-danger mr-auto"
              onClick={() => {
                if (!confirm(`Delete deal "${deal.title}"?`)) return;
                const res = deleteDeal(deal.id);
                if (res.ok) { toast('Deal deleted.', 'info'); onClose(); } else toast(res.error ?? 'Could not delete.', 'error');
              }}
            >
              <Trash2 size={13} /> Delete
            </button>
          )}
          <button className="btn btn-ghost" onClick={onClose}>Close</button>
          <button
            className="btn btn-primary"
            onClick={() => {
              updateDeal(deal.id, { notes, value: Number(value) || deal.value, probability: prob });
              toast('Deal updated.');
              onClose();
            }}
          >
            Save changes
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <p className="label">Move stage</p>
          <div className="flex flex-wrap gap-1.5">
            {STAGES.map((s) => (
              <button
                key={s.id}
                onClick={() => { moveDeal(deal.id, s.id, `Changed via deal panel`); toast(`Moved to ${s.label}.`); }}
                className="rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition"
                style={
                  deal.stage === s.id
                    ? { background: s.color, color: '#fff' }
                    : { background: 'var(--card-2)', color: 'var(--text-2)', border: '1px solid var(--border)' }
                }
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Deal value (USD)">
            <input className="input" type="number" value={value} onChange={(e) => setValue(e.target.value)} />
          </Field>
          <Field label="Owner">
            <select className="select" value={deal.ownerId} onChange={(e) => { updateDeal(deal.id, { ownerId: e.target.value }); toast('Owner updated.'); }}>
              {data.members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </Field>
          <Field label="Close date">
            <input
              className="input"
              type="date"
              value={new Date(deal.deadline).toISOString().slice(0, 10)}
              onChange={(e) => updateDeal(deal.id, { deadline: new Date(e.target.value).toISOString() })}
            />
          </Field>
          <Field label={`Probability — ${prob}%`}>
            <input type="range" min={0} max={100} step={5} value={prob} onChange={(e) => setProb(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
          </Field>
        </div>

        <div className="flex items-center gap-3 rounded-xl p-3" style={{ background: sm.accent }}>
          <div className="flex-1">
            <p className="text-[11px] font-semibold" style={{ color: sm.color }}>{sm.label}</p>
            <Progress value={deal.probability} tone={sm.color} height={5} />
          </div>
          <div className="flex items-center gap-2">
            <Avatar name={owner?.name ?? 'Unassigned'} color={owner?.color} size={26} />
            <span className="text-[11px] text-soft">{owner?.name}</span>
          </div>
        </div>

        <Field label="Deal notes">
          <textarea className="textarea min-h-[80px]" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>

        {customer && (
          <Link to={`/customers/${customer.id}`} onClick={onClose} className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-[11.5px]" style={{ background: 'var(--card-2)', border: '1px solid var(--border)' }}>
            <span className="flex items-center gap-2 text-soft">
              <Avatar name={customer.name} size={24} /> {customer.name} · {customer.company}
            </span>
            <ArrowRight size={13} className="text-muted-ink" />
          </Link>
        )}

        <div>
          <p className="label">Deal history</p>
          <div className="space-y-2">
            {[...deal.history].reverse().map((h) => {
              const by = data.members.find((m) => m.id === h.byId);
              return (
                <div key={h.id} className="flex gap-2.5 text-[11px]">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: stageMeta(h.to).color }} />
                  <div className="flex-1">
                    <p className="text-soft">
                      {h.from ? <>Moved <span className="capitalize">{h.from}</span> → <span className="font-semibold" style={{ color: stageMeta(h.to).color }}>{h.to}</span></> : <>Created in <span className="font-semibold" style={{ color: stageMeta(h.to).color }}>{h.to}</span></>}
                      <span className="text-muted-ink"> · {by?.name}</span>
                    </p>
                    <p className="text-[10px] text-muted-ink">{dateTime(h.at)}{h.note ? ` · ${h.note}` : ''}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Modal>
  );
}
