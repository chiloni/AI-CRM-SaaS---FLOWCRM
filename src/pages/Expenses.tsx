import React, { useMemo, useState } from 'react';
import { Plus, Trash2, Wallet } from 'lucide-react';
import { useStore } from '../lib/store';
import { metrics } from '../lib/metrics';
import { Card, Field, Modal, PageHeader, Stat, Tabs } from '../components/ui';
import { AreaChart, Donut } from '../components/charts';
import { compactMoney, dateShort, money } from '../lib/utils';
import type { Expense } from '../lib/types';

const CATEGORY_COLORS: Record<Expense['category'], string> = {
  Software: '#2f6bff',
  Marketing: '#a855f7',
  Travel: '#f59e0b',
  Office: '#22d3ee',
  Payroll: '#12b76a',
  Other: '#8ea0ba',
};

export default function Expenses() {
  const { data, addExpense, deleteExpense, toast } = useStore();
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<'all' | Expense['category']>('all');
  const m = useMemo(() => metrics(data), [data]);

  const expenses = category === 'all' ? data.expenses : data.expenses.filter((e) => e.category === category);
  const total = data.expenses.reduce((s, e) => s + e.amount, 0);
  const monthRevenue = m.revenue[m.revenue.length - 1].revenue;
  const monthExpenses = m.revenue[m.revenue.length - 1].expenses;

  const byCategory = (Object.keys(CATEGORY_COLORS) as Expense['category'][])
    .map((c) => ({ label: c, value: data.expenses.filter((e) => e.category === c).reduce((s, e) => s + e.amount, 0), color: CATEGORY_COLORS[c] }))
    .filter((c) => c.value > 0);

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Expenses"
        subtitle="Track spend and keep an eye on margin."
        actions={<button className="btn btn-primary" onClick={() => setOpen(true)}><Plus size={15} /> Add expense</button>}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Total spend" value={compactMoney(total)} sub={`${data.expenses.length} records`} icon={<Wallet size={15} />} tone="#f59e0b" />
        <Stat label="This month" value={compactMoney(monthExpenses)} sub="December" icon={<Wallet size={15} />} tone="#ef4444" />
        <Stat label="Revenue" value={compactMoney(monthRevenue)} sub="December" icon={<Wallet size={15} />} tone="#12b76a" />
        <Stat label="Net margin" value={compactMoney(monthRevenue - monthExpenses)} sub={`${(((monthRevenue - monthExpenses) / monthRevenue) * 100).toFixed(0)}% of revenue`} icon={<Wallet size={15} />} tone="#2f6bff" />
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_320px]">
        <Card>
          <div className="flex flex-wrap items-center gap-2 border-b p-3" style={{ borderColor: 'var(--border)' }}>
            <Tabs
              value={category}
              onChange={setCategory}
              tabs={[
                { id: 'all' as const, label: 'All', count: data.expenses.length },
                ...(Object.keys(CATEGORY_COLORS) as Expense['category'][]).map((c) => ({
                  id: c, label: c, count: data.expenses.filter((e) => e.category === c).length,
                })),
              ]}
            />
          </div>
          <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {expenses.map((e) => (
              <div key={e.id} className="flex items-center gap-3 px-4 py-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg text-[10px] font-bold" style={{ background: `${CATEGORY_COLORS[e.category]}1f`, color: CATEGORY_COLORS[e.category] }}>
                  {e.category.slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-medium text-body">{e.vendor}</p>
                  <p className="text-[10.5px] text-muted-ink">{e.category} · {dateShort(e.date)}{e.note ? ` · ${e.note}` : ''}</p>
                </div>
                <p className="text-[12px] font-semibold text-body">{money(e.amount)}</p>
                <button
                  className="btn btn-ghost btn-icon"
                  onClick={() => { deleteExpense(e.id); toast('Expense removed.', 'info'); }}
                  title="Delete"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
            {expenses.length === 0 && <p className="px-4 py-10 text-center text-xs text-muted-ink">No expenses in this category.</p>}
          </div>
        </Card>

        <div className="space-y-3">
          <Card className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-ink">Revenue vs expenses</p>
            <div className="mt-2">
              <AreaChart data={m.revenue.map((r) => ({ label: r.month, value: r.revenue }))} secondary={m.revenue.map((r) => r.expenses)} seriesLabel="Revenue" height={150} />
            </div>
          </Card>
          <Card className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-ink">Spend by category</p>
            <div className="mt-3 flex items-center gap-4">
              <Donut segments={byCategory} size={116} thickness={13} centerValue={compactMoney(total)} centerLabel="spend" />
              <div className="flex-1 space-y-1.5">
                {byCategory.map((c) => (
                  <div key={c.label} className="flex items-center justify-between text-[10.5px]">
                    <span className="flex items-center gap-1.5 text-muted-ink"><span className="h-1.5 w-1.5 rounded-full" style={{ background: c.color }} /> {c.label}</span>
                    <span className="text-body">{compactMoney(c.value)}</span>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>
      </div>

      <ExpenseForm open={open} onClose={() => setOpen(false)} onSubmit={(e) => { addExpense(e); toast('Expense recorded.'); setOpen(false); }} />
    </div>
  );
}

function ExpenseForm({ open, onClose, onSubmit }: { open: boolean; onClose: () => void; onSubmit: (e: Omit<Expense, 'id'>) => void }) {
  const [vendor, setVendor] = useState('');
  const [amount, setAmount] = useState('');
  const [cat, setCat] = useState<Expense['category']>('Software');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add expense"
      subtitle="Record a business cost against this workspace."
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button
            className="btn btn-primary"
            onClick={() => {
              if (!vendor.trim() || !Number(amount)) return;
              onSubmit({ vendor: vendor.trim(), amount: Number(amount), category: cat, date: new Date(date).toISOString(), note });
              setVendor(''); setAmount(''); setNote('');
            }}
          >
            Save expense
          </button>
        </>
      }
    >
      <div className="space-y-3.5">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Vendor"><input className="input" value={vendor} onChange={(e) => setVendor(e.target.value)} placeholder="AWS" /></Field>
          <Field label="Amount (USD)"><input className="input" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="240" /></Field>
          <Field label="Category">
            <select className="select" value={cat} onChange={(e) => setCat(e.target.value as Expense['category'])}>
              {Object.keys(CATEGORY_COLORS).map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Date"><input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        </div>
        <Field label="Note"><input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="What was it for?" /></Field>
      </div>
    </Modal>
  );
}
