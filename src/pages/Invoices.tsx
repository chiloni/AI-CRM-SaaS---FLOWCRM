import React, { useMemo, useState } from 'react';
import {
  BellRing, CheckCircle2, Download, FileText, Plus, Receipt, Send, Trash2, TrendingUp, Wallet,
} from 'lucide-react';
import { useStore } from '../lib/store';
import { metrics } from '../lib/metrics';
import { Avatar, Badge, Card, EmptyState, Field, Modal, PageHeader, Stat, Tabs } from '../components/ui';
import { BarChart } from '../components/charts';
import { downloadInvoicePdf } from '../lib/pdf';
import {
  compactMoney, dateShort, dateTime, invoiceBalance, invoiceTotal, money, statusTone, uid,
} from '../lib/utils';
import type { Invoice, InvoiceItem } from '../lib/types';

type Filter = 'all' | Invoice['status'];

export default function Invoices() {
  const { data, addInvoice, setInvoiceStatus, deleteInvoice, toast, can } = useStore();
  const [filter, setFilter] = useState<Filter>('all');
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const m = useMemo(() => metrics(data), [data]);

  const invoices = useMemo(
    () => (filter === 'all' ? data.invoices : data.invoices.filter((i) => i.status === filter)),
    [data.invoices, filter],
  );

  const paid = data.invoices.filter((i) => i.status === 'paid').reduce((s, i) => s + invoiceTotal(i), 0);
  const draft = data.invoices.filter((i) => i.status === 'draft').length;
  const previewInvoice = data.invoices.find((i) => i.id === preview);

  function sendReminders() {
    const overdue = data.invoices.filter((i) => i.status === 'overdue');
    if (overdue.length === 0) return toast('No overdue invoices. Nothing to send.', 'info');
    toast(`Reminder queued for ${overdue.length} overdue invoices.`, 'info');
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Invoices"
        subtitle="Create, send and track invoices. Download a PDF for any record."
        actions={
          <>
            <button className="btn btn-ghost" onClick={sendReminders}><BellRing size={14} /> Send reminders</button>
            {can('invoices.edit') && <button className="btn btn-primary" onClick={() => setOpen(true)}><Plus size={15} /> New invoice</button>}
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Collected" value={compactMoney(paid)} sub="paid invoices" icon={<CheckCircle2 size={15} />} tone="#12b76a" />
        <Stat label="Outstanding" value={compactMoney(m.outstanding)} sub={`${m.outstandingCount} invoices open`} icon={<Wallet size={15} />} tone="#f59e0b" />
        <Stat label="Overdue" value={compactMoney(m.overdueTotal)} sub={`${m.overdue.length} need chasing`} icon={<BellRing size={15} />} tone="#ef4444" />
        <Stat label="Drafts" value={draft} sub="not sent yet" icon={<FileText size={15} />} tone="#a855f7" />
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_320px]">
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 border-b p-3" style={{ borderColor: 'var(--border)' }}>
            <Tabs
              value={filter}
              onChange={setFilter}
              tabs={[
                { id: 'all' as Filter, label: 'All', count: data.invoices.length },
                { id: 'sent' as Filter, label: 'Sent', count: data.invoices.filter((i) => i.status === 'sent').length },
                { id: 'overdue' as Filter, label: 'Overdue', count: data.invoices.filter((i) => i.status === 'overdue').length },
                { id: 'paid' as Filter, label: 'Paid', count: data.invoices.filter((i) => i.status === 'paid').length },
                { id: 'draft' as Filter, label: 'Drafts', count: draft },
              ]}
            />
            <span className="ml-auto text-[10.5px] text-muted-ink">{money(invoices.reduce((s, i) => s + invoiceTotal(i), 0))} total</span>
          </div>

          {invoices.length === 0 ? (
            <EmptyState icon={<Receipt size={20} />} title="No invoices here" message="Change the filter or create a new invoice." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left">
                <thead>
                  <tr style={{ background: 'var(--card-2)' }}>
                    {['Invoice', 'Customer', 'Due', 'Amount', 'Status', ''].map((h) => (
                      <th key={h} className="table-head px-4 py-2.5">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((inv) => {
                    const c = data.customers.find((x) => x.id === inv.customerId);
                    const total = invoiceTotal(inv);
                    return (
                      <tr key={inv.id} className="border-t transition hover:bg-[var(--card-2)]" style={{ borderColor: 'var(--border)' }}>
                        <td className="px-4 py-2.5">
                          <button className="text-[12px] font-semibold hover:underline" style={{ color: 'var(--accent)' }} onClick={() => setPreview(inv.id)}>
                            {inv.number}
                          </button>
                          <p className="text-[10px] text-muted-ink">issued {dateShort(inv.issueDate)}</p>
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2">
                            <Avatar name={c?.name ?? 'C'} size={24} />
                            <div>
                              <p className="text-[11.5px] font-medium text-body">{c?.company}</p>
                              <p className="text-[10px] text-muted-ink">{c?.name}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-[11.5px] text-soft whitespace-nowrap">{dateShort(inv.dueDate)}</td>
                        <td className="px-4 py-2.5">
                          <p className="text-[12px] font-semibold text-body">{money(total)}</p>
                          {inv.status === 'paid' && inv.paidAt && <p className="text-[10px] text-muted-ink">paid {dateShort(inv.paidAt)}</p>}
                        </td>
                        <td className="px-4 py-2.5"><Badge tone={statusTone(inv.status)}>{inv.status}</Badge></td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center justify-end gap-1">
                            <button className="btn btn-ghost btn-icon" title="Download PDF" onClick={() => { downloadInvoicePdf(inv, c, data.settings.company); toast(`${inv.number} downloaded.`); }}>
                              <Download size={13} />
                            </button>
                            {inv.status === 'draft' && (
                              <button className="btn btn-ghost btn-icon" title="Mark as sent" onClick={() => { setInvoiceStatus(inv.id, 'sent'); toast(`${inv.number} marked as sent.`); }}>
                                <Send size={13} />
                              </button>
                            )}
                            {inv.status !== 'paid' && (
                              <button className="btn btn-ghost btn-icon" title="Mark as paid" onClick={() => { setInvoiceStatus(inv.id, 'paid'); toast(`${inv.number} marked as paid.`); }}>
                                <CheckCircle2 size={13} />
                              </button>
                            )}
                            {can('invoices.edit') && (
                              <button
                                className="btn btn-ghost btn-icon"
                                title="Delete"
                                onClick={() => {
                                  if (!confirm(`Delete invoice ${inv.number}?`)) return;
                                  const res = deleteInvoice(inv.id);
                                  toast(res.ok ? 'Invoice deleted.' : res.error ?? 'Failed', res.ok ? 'info' : 'error');
                                }}
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="space-y-3">
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-ink">Monthly revenue</p>
              <span className="chip" style={{ color: '#12b76a', background: 'rgba(18,183,106,0.12)', borderColor: 'transparent' }}>
                <TrendingUp size={10} /> {m.growth.toFixed(1)}%
              </span>
            </div>
            <p className="mt-1.5 text-[22px] font-bold text-body" style={{ fontFamily: 'var(--font-display)' }}>{money(m.revenue[m.revenue.length - 1].revenue)}</p>
            <p className="text-[10.5px] text-muted-ink">December · paid + invoiced work</p>
            <div className="mt-3">
              <BarChart data={m.revenue.slice(-6).map((r) => ({ label: r.month, value: r.revenue }))} height={128} />
            </div>
          </Card>

          <Card>
            <div className="px-4 pt-4 pb-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-ink">Needs attention</p>
            </div>
            <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
              {data.invoices.filter((i) => i.status === 'overdue' || i.status === 'draft').map((inv) => {
                const c = data.customers.find((x) => x.id === inv.customerId);
                return (
                  <div key={inv.id} className="flex items-center gap-2.5 px-4 py-2.5">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: inv.status === 'overdue' ? '#ef4444' : '#8b9cff' }} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11.5px] font-medium text-body">{c?.company}</p>
                      <p className="text-[10px] text-muted-ink">{inv.number} · {inv.status}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] font-semibold text-body">{money(invoiceBalance(inv))}</p>
                      {inv.status === 'draft' ? (
                        <button className="text-[9.5px] font-semibold" style={{ color: 'var(--accent)' }} onClick={() => { setInvoiceStatus(inv.id, 'sent'); toast('Invoice sent.', 'success'); }}>Send now</button>
                      ) : (
                        <button className="text-[9.5px] font-semibold" style={{ color: 'var(--accent)' }} onClick={() => { setInvoiceStatus(inv.id, 'paid'); toast('Marked as paid.'); }}>Mark paid</button>
                      )}
                    </div>
                  </div>
                );
              })}
              {data.invoices.filter((i) => i.status === 'overdue' || i.status === 'draft').length === 0 && (
                <p className="px-4 py-6 text-center text-[11px] text-muted-ink">Everything is up to date.</p>
              )}
            </div>
          </Card>
        </div>
      </div>

      <InvoiceForm open={open} onClose={() => setOpen(false)} />

      <Modal
        open={!!previewInvoice}
        onClose={() => setPreview(null)}
        title={previewInvoice?.number ?? 'Invoice'}
        subtitle={previewInvoice ? `Issued ${dateShort(previewInvoice.issueDate)} · due ${dateShort(previewInvoice.dueDate)}` : undefined}
        footer={
          previewInvoice && (
            <>
              <button className="btn btn-ghost" onClick={() => setPreview(null)}>Close</button>
              <button className="btn btn-primary" onClick={() => { downloadInvoicePdf(previewInvoice, data.customers.find((c) => c.id === previewInvoice.customerId), data.settings.company); toast('PDF downloaded.'); }}>
                <Download size={14} /> Download PDF
              </button>
            </>
          )
        }
      >
        {previewInvoice && <InvoicePreview invoice={previewInvoice} />}
      </Modal>
    </div>
  );
}

function InvoicePreview({ invoice }: { invoice: Invoice }) {
  const { data } = useStore();
  const c = data.customers.find((x) => x.id === invoice.customerId);
  const subtotal = invoice.items.reduce((s, i) => s + i.qty * i.rate, 0);
  const tax = (subtotal * invoice.taxRate) / 100;
  return (
    <div className="rounded-xl p-4" style={{ background: 'var(--card-2)', border: '1px solid var(--border)' }}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-muted-ink">Billed to</p>
          <p className="mt-0.5 text-[13px] font-semibold text-body">{c?.company}</p>
          <p className="text-[11px] text-muted-ink">{c?.name} · {c?.email}</p>
        </div>
        <Badge tone={statusTone(invoice.status)}>{invoice.status}</Badge>
      </div>
      <div className="my-3 divider" />
      <table className="w-full text-[11px]">
        <thead>
          <tr className="text-muted-ink">
            <th className="pb-1 text-left font-medium">Description</th>
            <th className="pb-1 text-right font-medium">Qty</th>
            <th className="pb-1 text-right font-medium">Rate</th>
            <th className="pb-1 text-right font-medium">Amount</th>
          </tr>
        </thead>
        <tbody>
          {invoice.items.map((i) => (
            <tr key={i.id} className="border-t" style={{ borderColor: 'var(--border)' }}>
              <td className="py-1.5 text-soft">{i.description}</td>
              <td className="py-1.5 text-right text-muted-ink">{i.qty}</td>
              <td className="py-1.5 text-right text-muted-ink">{money(i.rate)}</td>
              <td className="py-1.5 text-right font-medium text-body">{money(i.qty * i.rate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-3 space-y-1 border-t pt-2 text-[11px]" style={{ borderColor: 'var(--border)' }}>
        <div className="flex justify-between text-muted-ink"><span>Subtotal</span><span>{money(subtotal)}</span></div>
        <div className="flex justify-between text-muted-ink"><span>Tax ({invoice.taxRate}%)</span><span>{money(tax)}</span></div>
        <div className="flex justify-between pt-1 text-[13px] font-bold text-body"><span>Total</span><span>{money(invoiceTotal(invoice))}</span></div>
      </div>
      {invoice.notes && <p className="mt-3 text-[10.5px] leading-relaxed text-muted-ink">{invoice.notes}</p>}
      {invoice.paidAt && <p className="mt-2 text-[10px] font-medium" style={{ color: '#12b76a' }}>Paid {dateTime(invoice.paidAt)}</p>}
    </div>
  );
}

function InvoiceForm({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, addInvoice, toast } = useStore();
  const [customerId, setCustomerId] = useState(data.customers[0]?.id ?? '');
  const [dueDays, setDueDays] = useState('30');
  const [taxRate, setTaxRate] = useState('8');
  const [notes, setNotes] = useState('Payment due within 30 days. Bank transfer preferred.');
  const [items, setItems] = useState<InvoiceItem[]>([{ id: uid('it'), description: 'Professional plan — annual', qty: 1, rate: 4800 }]);
  const [error, setError] = useState('');

  const subtotal = items.reduce((s, i) => s + i.qty * i.rate, 0);
  const tax = (subtotal * Number(taxRate || 0)) / 100;

  function submit() {
    if (!customerId) return setError('Choose a customer.');
    if (items.some((i) => !i.description.trim() || i.qty <= 0 || i.rate < 0)) return setError('Every line needs a description and valid quantity.');
    const inv = addInvoice({
      customerId,
      items,
      taxRate: Number(taxRate) || 0,
      notes,
      dueDate: new Date(Date.now() + Number(dueDays) * 86400000).toISOString(),
      status: 'draft',
    });
    if (inv) {
      toast(`Invoice ${inv.number} created.`);
      onClose();
      setItems([{ id: uid('it'), description: '', qty: 1, rate: 0 }]);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      width={620}
      title="New invoice"
      subtitle="Add line items. The PDF uses your workspace settings."
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={submit}>Create invoice</button>
        </>
      }
    >
      <div className="space-y-3.5">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Customer">
            <select className="select" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              {data.customers.map((c) => <option key={c.id} value={c.id}>{c.company}</option>)}
            </select>
          </Field>
          <Field label="Due in (days)">
            <input className="input" type="number" value={dueDays} onChange={(e) => setDueDays(e.target.value)} />
          </Field>
          <Field label="Tax rate (%)">
            <input className="input" type="number" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} />
          </Field>
        </div>

        <div>
          <p className="label">Line items</p>
          <div className="space-y-2">
            {items.map((item) => (
              <div key={item.id} className="flex gap-2">
                <input
                  className="input flex-1"
                  placeholder="Description"
                  value={item.description}
                  onChange={(e) => setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, description: e.target.value } : x)))}
                />
                <input
                  className="input w-16"
                  type="number"
                  value={item.qty}
                  onChange={(e) => setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, qty: Number(e.target.value) } : x)))}
                />
                <input
                  className="input w-24"
                  type="number"
                  value={item.rate}
                  onChange={(e) => setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, rate: Number(e.target.value) } : x)))}
                />
                <button
                  className="btn btn-ghost btn-icon shrink-0"
                  onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                  disabled={items.length === 1}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
          <button className="btn btn-ghost btn-sm mt-2" onClick={() => setItems((prev) => [...prev, { id: uid('it'), description: '', qty: 1, rate: 0 }])}>
            <Plus size={12} /> Add line
          </button>
        </div>

        <Field label="Notes">
          <textarea className="textarea min-h-[64px]" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>

        <div className="rounded-xl p-3 text-[11.5px]" style={{ background: 'var(--card-2)' }}>
          <div className="flex justify-between text-muted-ink"><span>Subtotal</span><span>{money(subtotal)}</span></div>
          <div className="flex justify-between text-muted-ink"><span>Tax ({taxRate || 0}%)</span><span>{money(tax)}</span></div>
          <div className="mt-1 flex justify-between border-t pt-1.5 font-bold text-body" style={{ borderColor: 'var(--border)' }}>
            <span>Total</span><span>{money(subtotal + tax)}</span>
          </div>
        </div>
        {error && <div className="rounded-lg px-3 py-2 text-[11.5px]" style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444' }}>{error}</div>}
      </div>
    </Modal>
  );
}
