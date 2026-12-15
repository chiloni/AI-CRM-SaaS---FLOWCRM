import React, { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Briefcase, Building2, CalendarClock, FileText, Globe, Mail, MapPin, Paperclip,
  Phone, Plus, Trash2, Upload,
} from 'lucide-react';
import { useStore } from '../lib/store';
import { Avatar, Badge, Card, Modal, Progress, SectionTitle } from '../components/ui';
import CustomerForm from '../components/CustomerForm';
import { dateTime, dateShort, money, stageMeta, statusTone, timeAgo } from '../lib/utils';

export default function CustomerDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { data, updateCustomer, addNote, addInteraction, addAttachment, deleteCustomer, toast, can, user } = useStore();
  const customer = data.customers.find((c) => c.id === id);
  const [note, setNote] = useState('');
  const [logOpen, setLogOpen] = useState(false);
  const [logType, setLogType] = useState<'call' | 'email' | 'meeting' | 'task'>('call');
  const [logText, setLogText] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!customer) {
    return (
      <Card className="p-10 text-center">
        <p className="text-sm font-semibold text-body">Customer not found</p>
        <p className="mt-1 text-xs text-muted-ink">It may have been deleted.</p>
        <button className="btn btn-primary mt-4" onClick={() => nav('/customers')}>Back to customers</button>
      </Card>
    );
  }

  const owner = data.members.find((m) => m.id === customer.ownerId);
  const deals = data.deals.filter((d) => d.customerId === customer.id);
  const invoices = data.invoices.filter((i) => i.customerId === customer.id);
  const appointments = data.appointments.filter((a) => a.customerId === customer.id);
  const openPipeline = deals.filter((d) => !['won', 'lost'].includes(d.stage)).reduce((s, d) => s + d.value, 0);
  const timeline = [
    ...customer.interactions.map((i) => ({ id: i.id, at: i.at, type: i.type, text: i.summary, byId: i.byId })),
    ...customer.notes.map((n) => ({ id: n.id, at: n.createdAt, type: 'note' as const, text: n.body, byId: n.authorId })),
  ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  function submitNote() {
    if (!note.trim()) return;
    addNote(customer!.id, note.trim());
    setNote('');
    toast('Note saved to the customer record.');
  }

  function uploadFile(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      const res = addAttachment(customer!.id, {
        name: file.name, size: file.size, type: file.type, dataUrl: String(reader.result),
      });
      toast(res.ok ? `${file.name} attached.` : res.error ?? 'Upload failed.', res.ok ? 'success' : 'error');
    };
    reader.onerror = () => toast('Could not read that file.', 'error');
    reader.readAsDataURL(file);
  }

  return (
    <div className="animate-fade-up">
      <button onClick={() => nav('/customers')} className="mb-4 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-muted-ink transition hover:text-body">
        <ArrowLeft size={13} /> All customers
      </button>

      <Card className="overflow-hidden">
        <div className="h-20" style={{ background: 'linear-gradient(120deg, rgba(47,107,255,0.32), rgba(168,85,247,0.16), transparent)' }} />
        <div className="flex flex-wrap items-start gap-4 px-5 pb-4">
          <div className="-mt-8">
            <Avatar name={customer.name} size={64} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[20px] font-bold tracking-tight text-body" style={{ fontFamily: 'var(--font-display)' }}>{customer.name}</h1>
              <Badge tone={statusTone(customer.status)}>{customer.status}</Badge>
              <span className="chip">{customer.segment}</span>
            </div>
            <p className="mt-0.5 text-[12px] text-muted-ink">{customer.company} · owned by {owner?.name ?? 'Unassigned'} · added {dateShort(customer.createdAt)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-ghost btn-sm" onClick={() => setLogOpen(true)}><Plus size={13} /> Log activity</button>
            <button className="btn btn-ghost btn-sm" onClick={() => setEditOpen(true)}>Edit</button>
            <Link to="/ai" className="btn btn-primary btn-sm">Ask Flow AI</Link>
          </div>
        </div>
      </Card>

      <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_320px]">
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Lifetime value', value: money(customer.lifetimeValue) },
              { label: 'Open pipeline', value: money(openPipeline) },
              { label: 'Deals', value: deals.length },
            ].map((s) => (
              <Card key={s.label} className="p-3.5">
                <p className="text-[10px] uppercase tracking-wider text-muted-ink">{s.label}</p>
                <p className="mt-1 text-[16px] font-bold text-body" style={{ fontFamily: 'var(--font-display)' }}>{s.value}</p>
              </Card>
            ))}
          </div>

          <Card>
            <SectionTitle title="Timeline" action={<span className="text-[10.5px] text-muted-ink">{timeline.length} events</span>} />
            <div className="px-5 pb-4">
              <div className="mb-4 flex gap-2">
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Add a note about this relationship…"
                  className="textarea min-h-[64px] resize-y"
                />
              </div>
              <div className="mb-4 flex justify-end">
                <button className="btn btn-primary btn-sm" onClick={submitNote} disabled={!note.trim()}>Save note</button>
              </div>
              <div className="space-y-3">
                {timeline.map((t) => {
                  const by = data.members.find((m) => m.id === t.byId);
                  const icons: Record<string, React.ReactNode> = {
                    call: <Phone size={11} />, email: <Mail size={11} />, meeting: <CalendarClock size={11} />,
                    note: <FileText size={11} />, task: <Briefcase size={11} />,
                  };
                  return (
                    <div key={t.id} className="flex gap-3">
                      <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full" style={{ background: 'var(--card-3)', color: 'var(--muted)' }}>
                        {icons[t.type] ?? <FileText size={11} />}
                      </div>
                      <div className="min-w-0 flex-1 border-b pb-3" style={{ borderColor: 'var(--border)' }}>
                        <p className="text-[12px] leading-relaxed text-soft">{t.text}</p>
                        <p className="mt-0.5 text-[10px] text-muted-ink">
                          <span className="font-medium">{by?.name ?? 'System'}</span> · {t.type} · {dateTime(t.at)}
                        </p>
                      </div>
                    </div>
                  );
                })}
                {timeline.length === 0 && <p className="py-6 text-center text-xs text-muted-ink">No activity yet. Log a call or add a note.</p>}
              </div>
            </div>
          </Card>

          <Card>
            <SectionTitle
              title="Deals"
              action={<Link to="/pipeline" className="text-[10.5px] font-semibold" style={{ color: 'var(--accent)' }}>Pipeline</Link>}
            />
            <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
              {deals.map((d) => {
                const sm = stageMeta(d.stage);
                return (
                  <div key={d.id} className="flex items-center gap-3 px-5 py-2.5">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: sm.color }} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-medium text-body">{d.title}</p>
                      <p className="text-[10px] text-muted-ink">{sm.label} · {d.probability}% · closes {dateShort(d.deadline)}</p>
                    </div>
                    <span className="text-[12px] font-semibold text-body">{money(d.value)}</span>
                  </div>
                );
              })}
              {deals.length === 0 && <p className="px-5 py-6 text-center text-xs text-muted-ink">No deals for this account yet.</p>}
            </div>
          </Card>
        </div>

        <div className="space-y-3">
          <Card className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-ink">Contact</p>
            <div className="mt-3 space-y-2.5 text-[11.5px]">
              <a href={`mailto:${customer.email}`} className="flex items-center gap-2 text-soft hover:text-body"><Mail size={13} className="text-muted-ink" /> <span className="truncate">{customer.email || '—'}</span></a>
              <p className="flex items-center gap-2 text-soft"><Phone size={13} className="text-muted-ink" /> {customer.phone || '—'}</p>
              <p className="flex items-center gap-2 text-soft"><Building2 size={13} className="text-muted-ink" /> {customer.company}</p>
              <p className="flex items-center gap-2 text-soft"><MapPin size={13} className="text-muted-ink" /> {customer.location || '—'}</p>
              <p className="flex items-center gap-2 text-soft"><Globe size={13} className="text-muted-ink" /> {customer.website || '—'}</p>
            </div>
            <div className="my-3 divider" />
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-ink">Assigned to</p>
            <select
              className="select mt-2"
              value={customer.ownerId}
              onChange={(e) => {
                updateCustomer(customer.id, { ownerId: e.target.value });
                toast('Customer reassigned.');
              }}
            >
              {data.members.map((m) => <option key={m.id} value={m.id}>{m.name} · {m.role}</option>)}
            </select>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {customer.tags.map((t) => <span key={t} className="chip">{t}</span>)}
            </div>
          </Card>

          <Card>
            <SectionTitle title="Invoices" action={<span className="text-[10.5px] text-muted-ink">{invoices.length}</span>} />
            <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
              {invoices.map((inv) => {
                const total = inv.items.reduce((s, i) => s + i.qty * i.rate, 0) * (1 + inv.taxRate / 100);
                return (
                  <div key={inv.id} className="flex items-center gap-2 px-5 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11.5px] font-medium text-body">{inv.number}</p>
                      <p className="text-[10px] text-muted-ink">due {dateShort(inv.dueDate)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11.5px] font-semibold text-body">{money(total)}</p>
                      <Badge tone={statusTone(inv.status)}>{inv.status}</Badge>
                    </div>
                  </div>
                );
              })}
              {invoices.length === 0 && <p className="px-5 py-5 text-center text-[11px] text-muted-ink">No invoices yet.</p>}
            </div>
          </Card>

          <Card>
            <SectionTitle
              title="Attachments"
              action={
                <button className="btn btn-ghost btn-sm" onClick={() => fileRef.current?.click()}>
                  <Upload size={12} /> Upload
                </button>
              }
            />
            <input
              ref={fileRef}
              type="file"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) uploadFile(f);
                e.target.value = '';
              }}
            />
            <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
              {customer.attachments.map((a) => (
                <div key={a.id} className="flex items-center gap-2 px-5 py-2.5">
                  <Paperclip size={13} className="shrink-0 text-muted-ink" />
                  <div className="min-w-0 flex-1">
                    {a.dataUrl ? (
                      <a href={a.dataUrl} download={a.name} className="truncate text-[11.5px] font-medium hover:underline" style={{ color: 'var(--accent)' }}>{a.name}</a>
                    ) : (
                      <p className="truncate text-[11.5px] font-medium text-body">{a.name}</p>
                    )}
                    <p className="text-[10px] text-muted-ink">{(a.size / 1024).toFixed(0)} KB · {timeAgo(a.createdAt)}</p>
                  </div>
                </div>
              ))}
              {customer.attachments.length === 0 && <p className="px-5 py-5 text-center text-[11px] text-muted-ink">PDFs, images and docs up to 2.5 MB.</p>}
            </div>
          </Card>

          <Card>
            <SectionTitle title="Appointments" action={<CalendarClock size={13} className="text-muted-ink" />} />
            <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
              {appointments.map((a) => (
                <div key={a.id} className="px-5 py-2.5">
                  <p className="text-[11.5px] font-medium text-body">{a.title}</p>
                  <p className="text-[10px] text-muted-ink">{dateTime(a.start)} · {a.durationMin} min</p>
                </div>
              ))}
              {appointments.length === 0 && <p className="px-5 py-5 text-center text-[11px] text-muted-ink">No meetings booked.</p>}
            </div>
          </Card>

          {can('customers.delete') && (
            <button
              className="btn btn-danger w-full"
              onClick={() => {
                if (!confirm(`Delete ${customer.name}? This removes their deals and invoices.`)) return;
                const res = deleteCustomer(customer.id);
                if (res.ok) {
                  toast('Customer deleted.', 'info');
                  nav('/customers');
                } else toast(res.error ?? 'Could not delete.', 'error');
              }}
            >
              <Trash2 size={14} /> Delete customer
            </button>
          )}
        </div>
      </div>

      <Modal
        open={logOpen}
        onClose={() => setLogOpen(false)}
        title="Log activity"
        subtitle={`Record an interaction with ${customer.name}.`}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setLogOpen(false)}>Cancel</button>
            <button
              className="btn btn-primary"
              onClick={() => {
                if (!logText.trim()) return;
                addInteraction(customer.id, logType, logText.trim());
                setLogText('');
                setLogOpen(false);
                toast('Activity logged.');
              }}
            >
              Save activity
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <span className="label">Type</span>
            <div className="flex flex-wrap gap-1.5">
              {(['call', 'email', 'meeting', 'task'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setLogType(t)}
                  className="btn btn-sm capitalize"
                  style={logType === t ? { background: 'var(--accent)', color: '#fff' } : { background: 'var(--card-2)', color: 'var(--text-2)', border: '1px solid var(--border)' }}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="label">Summary</span>
            <textarea className="textarea min-h-[90px]" value={logText} onChange={(e) => setLogText(e.target.value)} placeholder="What happened and what is next?" />
          </div>
        </div>
      </Modal>

      <CustomerForm open={editOpen} onClose={() => setEditOpen(false)} customer={customer} />
    </div>
  );
}
