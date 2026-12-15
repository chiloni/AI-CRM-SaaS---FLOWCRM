import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Download, Filter, Plus, SearchX, SlidersHorizontal, Trash2, Users } from 'lucide-react';
import { useStore } from '../lib/store';
import { Avatar, Badge, Card, EmptyState, PageHeader, SearchInput } from '../components/ui';
import CustomerForm from '../components/CustomerForm';
import { PLANS, dateShort, money, statusTone, timeAgo } from '../lib/utils';

export default function Customers() {
  const { data, can, deleteCustomer, toast } = useStore();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'all' | 'lead' | 'customer' | 'churned'>('all');
  const [segment, setSegment] = useState('all');
  const [owner, setOwner] = useState('all');
  const [sort, setSort] = useState<'recent' | 'value' | 'name'>('recent');
  const [formOpen, setFormOpen] = useState(params.get('new') === '1');
  const [editing, setEditing] = useState<string | null>(null);

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase();
    let list = data.customers.filter((c) => {
      const matchesTerm = !term || `${c.name} ${c.company} ${c.email} ${c.tags.join(' ')}`.toLowerCase().includes(term);
      const matchesStatus = status === 'all' || c.status === status;
      const matchesSegment = segment === 'all' || c.segment === segment;
      const matchesOwner = owner === 'all' || c.ownerId === owner;
      return matchesTerm && matchesStatus && matchesSegment && matchesOwner;
    });
    list = [...list].sort((a, b) => {
      if (sort === 'value') return b.lifetimeValue - a.lifetimeValue;
      if (sort === 'name') return a.name.localeCompare(b.name);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
    return list;
  }, [data.customers, query, status, segment, owner, sort]);

  const limit = PLANS[data.subscription.plan].limits.customers;

  function closeForm() {
    setFormOpen(false);
    setEditing(null);
    if (params.get('new')) {
      params.delete('new');
      setParams(params, { replace: true });
    }
  }

  function exportCsv() {
    const header = ['Name', 'Company', 'Email', 'Phone', 'Status', 'Segment', 'Owner', 'Lifetime value', 'Last contact'];
    const lines = rows.map((c) => [
      c.name, c.company, c.email, c.phone, c.status, c.segment,
      data.members.find((m) => m.id === c.ownerId)?.name ?? '', String(c.lifetimeValue), c.lastContactAt.slice(0, 10),
    ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','));
    const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'flowcrm-customers.csv';
    a.click();
    URL.revokeObjectURL(a.href);
    toast(`${rows.length} customers exported.`, 'info');
  }

  const activeFilters = [status !== 'all', segment !== 'all', owner !== 'all'].filter(Boolean).length;

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Customers"
        subtitle={`${data.customers.length} of ${limit >= 1000000 ? 'unlimited' : limit} records · ${data.customers.filter((c) => c.status === 'lead').length} leads · ${data.customers.filter((c) => c.status === 'customer').length} customers`}
        actions={
          <>
            <button className="btn btn-ghost" onClick={exportCsv}><Download size={14} /> Export</button>
            <button className="btn btn-primary" onClick={() => setFormOpen(true)}><Plus size={15} /> New customer</button>
          </>
        }
      />

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b p-3" style={{ borderColor: 'var(--border)' }}>
          <SearchInput value={query} onChange={setQuery} placeholder="Search name, company, email or tag…" />
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <SlidersHorizontal size={12} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-ink" />
              <select className="select h-9 w-auto pl-7 pr-7 text-xs" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
                <option value="all">All statuses</option>
                <option value="lead">Leads</option>
                <option value="customer">Customers</option>
                <option value="churned">Churned</option>
              </select>
            </div>
            <select className="select h-9 w-auto pr-7 text-xs" value={segment} onChange={(e) => setSegment(e.target.value)}>
              <option value="all">All segments</option>
              <option>Enterprise</option>
              <option>SMB</option>
              <option>Startup</option>
              <option>Agency</option>
            </select>
            <select className="select h-9 w-auto pr-7 text-xs" value={owner} onChange={(e) => setOwner(e.target.value)}>
              <option value="all">All owners</option>
              {data.members.filter((m) => m.status === 'active').map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
            <select className="select h-9 w-auto pr-7 text-xs" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
              <option value="recent">Newest first</option>
              <option value="value">Highest value</option>
              <option value="name">Name A–Z</option>
            </select>
            {activeFilters > 0 && (
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => { setStatus('all'); setSegment('all'); setOwner('all'); }}
              >
                <Filter size={12} /> Clear ({activeFilters})
              </button>
            )}
          </div>
        </div>

        {rows.length === 0 ? (
          <EmptyState
            icon={<SearchX size={20} />}
            title="No customers match these filters"
            message="Try a different search term, or clear the filters to see all records."
            action={<button className="btn btn-ghost btn-sm" onClick={() => { setQuery(''); setStatus('all'); setSegment('all'); setOwner('all'); }}>Clear filters</button>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left">
              <thead>
                <tr style={{ background: 'var(--card-2)' }}>
                  {['Customer', 'Status', 'Segment', 'Owner', 'Lifetime value', 'Last contact', ''].map((h) => (
                    <th key={h} className="table-head px-4 py-2.5 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => {
                  const owner = data.members.find((m) => m.id === c.ownerId);
                  const tone = statusTone(c.status);
                  return (
                    <tr
                      key={c.id}
                      onClick={() => nav(`/customers/${c.id}`)}
                      className="cursor-pointer border-t transition hover:bg-[var(--card-2)]"
                      style={{ borderColor: 'var(--border)' }}
                    >
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={c.name} size={32} />
                          <div className="min-w-0">
                            <p className="truncate text-[12.5px] font-semibold text-body">{c.name}</p>
                            <p className="truncate text-[11px] text-muted-ink">{c.company} · {c.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-2.5"><Badge tone={tone}>{c.status}</Badge></td>
                      <td className="px-4 py-2.5"><span className="chip">{c.segment}</span></td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <Avatar name={owner?.name ?? 'Unassigned'} color={owner?.color} size={22} />
                          <span className="whitespace-nowrap text-[11.5px] text-soft">{owner?.name ?? 'Unassigned'}</span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-[12px] font-semibold text-body">{money(c.lifetimeValue)}</td>
                      <td className="px-4 py-2.5 text-[11.5px] text-muted-ink whitespace-nowrap">{timeAgo(c.lastContactAt)}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            className="btn btn-ghost btn-icon"
                            title="Edit"
                            onClick={(e) => { e.stopPropagation(); setEditing(c.id); }}
                          >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
                          </button>
                          {can('customers.delete') && (
                            <button
                              className="btn btn-ghost btn-icon"
                              title="Delete"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (confirm(`Delete ${c.name} and all related deals and invoices?`)) {
                                  const res = deleteCustomer(c.id);
                                  toast(res.ok ? `${c.name} deleted.` : res.error ?? 'Could not delete.', res.ok ? 'info' : 'error');
                                }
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

        <div className="flex items-center justify-between border-t px-4 py-2.5 text-[11px] text-muted-ink" style={{ borderColor: 'var(--border)' }}>
          <span className="flex items-center gap-1.5"><Users size={12} /> Showing {rows.length} of {data.customers.length} records</span>
          <span>Sorted by {sort === 'recent' ? 'newest' : sort === 'value' ? 'value' : 'name'} · updated {dateShort(new Date().toISOString())}</span>
        </div>
      </Card>

      <CustomerForm open={formOpen} onClose={closeForm} />
      <CustomerForm open={!!editing} onClose={() => setEditing(null)} customer={data.customers.find((c) => c.id === editing) ?? null} />
    </div>
  );
}
