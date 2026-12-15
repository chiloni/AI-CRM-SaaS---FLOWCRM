import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowRight, CalendarClock, GripVertical, Plus, Sparkles, Target } from 'lucide-react';
import { useStore } from '../lib/store';
import { metrics } from '../lib/metrics';
import { Avatar, Badge, Card, PageHeader, Progress, SearchInput } from '../components/ui';
import { DealDetail, DealForm } from '../components/DealModals';
import { OPEN_STAGES, STAGES, clsx, compactMoney, dateShort, money, stageMeta } from '../lib/utils';
import type { Deal, Stage } from '../lib/types';

export default function Pipeline() {
  const { data, moveDeal, user, toast, can } = useStore();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [owner, setOwner] = useState('all');
  const [formOpen, setFormOpen] = useState(params.get('new') === '1');
  const [selected, setSelected] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<Stage | null>(null);
  const m = useMemo(() => metrics(data), [data]);

  const visible = useMemo(
    () =>
      data.deals.filter((d) => {
        const term = query.trim().toLowerCase();
        const customer = data.customers.find((c) => c.id === d.customerId);
        const matchTerm = !term || `${d.title} ${customer?.company ?? ''}`.toLowerCase().includes(term);
        const matchOwner = owner === 'all' || d.ownerId === owner;
        return matchTerm && matchOwner;
      }),
    [data.deals, data.customers, query, owner],
  );

  function handleDrop(stage: Stage) {
    if (!dragId) return;
    const deal = data.deals.find((d) => d.id === dragId);
    setDragOver(null);
    setDragId(null);
    if (!deal || deal.stage === stage) return;
    if (!can('deals.edit')) {
      toast('Your role cannot change deal stages.', 'error');
      return;
    }
    moveDeal(deal.id, stage, 'Moved on the Kanban board');
    toast(`${deal.title} moved to ${stageMeta(stage).label}.`, stage === 'won' ? 'success' : 'info');
  }

  const selectedDeal = data.deals.find((d) => d.id === selected) ?? null;
  const myDeals = data.deals.filter((d) => d.ownerId === user?.id && OPEN_STAGES.includes(d.stage));

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Sales pipeline"
        subtitle="Drag deals between stages. Every move is recorded in the deal history."
        actions={
          <>
            <span className="chip hidden sm:inline-flex"><Target size={11} /> {compactMoney(m.pipelineValue)} open</span>
            <button className="btn btn-primary" onClick={() => setFormOpen(true)}><Plus size={15} /> New deal</button>
          </>
        }
      />

      <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Open pipeline', value: compactMoney(m.pipelineValue), hint: `${m.openDealCount} deals` },
          { label: 'Weighted forecast', value: compactMoney(m.weightedPipeline), hint: 'probability adjusted' },
          { label: 'Won this quarter', value: compactMoney(m.wonValue), hint: `${data.deals.filter((d) => d.stage === 'won').length} closed won` },
          { label: 'Win rate', value: `${m.winRate.toFixed(0)}%`, hint: `${money(m.avgDeal)} avg deal` },
        ].map((s) => (
          <Card key={s.label} className="p-3.5">
            <p className="text-[10px] uppercase tracking-wider text-muted-ink">{s.label}</p>
            <p className="mt-1 text-[18px] font-bold text-body" style={{ fontFamily: 'var(--font-display)' }}>{s.value}</p>
            <p className="text-[10px] text-muted-ink">{s.hint}</p>
          </Card>
        ))}
      </div>

      <Card className="mb-3 flex flex-wrap items-center gap-2 p-3">
        <SearchInput value={query} onChange={setQuery} placeholder="Search deals or companies…" />
        <select className="select h-9 w-auto pr-7 text-xs" value={owner} onChange={(e) => setOwner(e.target.value)}>
          <option value="all">All owners</option>
          {data.members.filter((x) => x.status === 'active').map((mm) => <option key={mm.id} value={mm.id}>{mm.name}</option>)}
        </select>
        {myDeals.length > 0 && (
          <span className="chip" style={{ color: 'var(--accent)', background: 'var(--accent-soft)', borderColor: 'transparent' }}>
            <Sparkles size={10} /> You own {myDeals.length} open deals
          </span>
        )}
        <span className="ml-auto hidden text-[10.5px] text-muted-ink sm:block">Tip: drag a card to another column to update the stage</span>
      </Card>

      <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-3">
        {STAGES.map((stage) => {
          const deals = visible.filter((d) => d.stage === stage.id);
          const total = deals.reduce((s, d) => s + d.value, 0);
          return (
            <div
              key={stage.id}
              onDragOver={(e) => { e.preventDefault(); setDragOver(stage.id); }}
              onDragLeave={() => setDragOver((s) => (s === stage.id ? null : s))}
              onDrop={() => handleDrop(stage.id)}
              className={clsx('flex w-[272px] shrink-0 flex-col rounded-2xl transition')}
              style={{
                background: dragOver === stage.id ? stage.accent : 'var(--card-2)',
                border: `1px solid ${dragOver === stage.id ? stage.color : 'var(--border)'}`,
                minHeight: 460,
              }}
            >
              <div className="flex items-center gap-2 px-3 py-3">
                <span className="h-2 w-2 rounded-full" style={{ background: stage.color }} />
                <p className="text-[11.5px] font-semibold text-body">{stage.label}</p>
                <span className="rounded px-1.5 py-0.5 text-[10px] font-semibold" style={{ background: 'var(--card-3)', color: 'var(--muted)' }}>{deals.length}</span>
                <span className="ml-auto text-[10.5px] font-semibold" style={{ color: stage.color }}>{compactMoney(total)}</span>
              </div>
              <div className="flex-1 space-y-2 px-2 pb-2">
                {deals.map((deal) => (
                  <DealCard
                    key={deal.id}
                    deal={deal}
                    onOpen={() => setSelected(deal.id)}
                    onDragStart={() => setDragId(deal.id)}
                    onDragEnd={() => { setDragId(null); setDragOver(null); }}
                    dragging={dragId === deal.id}
                  />
                ))}
                {deals.length === 0 && (
                  <div className="flex h-24 items-center justify-center rounded-xl border border-dashed text-[10.5px] text-muted-ink" style={{ borderColor: 'var(--border)' }}>
                    Drop a deal here
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <DealForm
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          if (params.get('new')) { params.delete('new'); setParams(params, { replace: true }); }
        }}
      />
      <DealDetail deal={selectedDeal} onClose={() => setSelected(null)} />
    </div>
  );
}

function DealCard({
  deal, onOpen, onDragStart, onDragEnd, dragging,
}: { deal: Deal; onOpen: () => void; onDragStart: () => void; onDragEnd: () => void; dragging: boolean }) {
  const { data } = useStore();
  const customer = data.customers.find((c) => c.id === deal.customerId);
  const owner = data.members.find((m) => m.id === deal.ownerId);
  const sm = stageMeta(deal.stage);
  const overdue = new Date(deal.deadline).getTime() < Date.now() && !['won', 'lost'].includes(deal.stage);

  return (
    <div
      draggable
      onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; onDragStart(); }}
      onDragEnd={onDragEnd}
      onClick={onOpen}
      className={clsx('group cursor-grab rounded-xl p-2.5 transition active:cursor-grabbing', dragging && 'opacity-40')}
      style={{ background: 'var(--card)', border: '1px solid var(--border)', boxShadow: 'var(--shadow)' }}
    >
      <div className="flex items-start gap-1.5">
        <GripVertical size={12} className="mt-0.5 shrink-0 text-muted-ink opacity-0 transition group-hover:opacity-100" />
        <p className="flex-1 text-[12px] font-semibold leading-snug text-body">{deal.title}</p>
      </div>
      <p className="mt-0.5 truncate pl-[18px] text-[10.5px] text-muted-ink">{customer?.company}</p>
      <div className="mt-2 flex items-center justify-between">
        <span className="text-[12.5px] font-bold text-body" style={{ fontFamily: 'var(--font-display)' }}>{money(deal.value)}</span>
        <Avatar name={owner?.name ?? 'U'} color={owner?.color} size={22} />
      </div>
      <div className="mt-2">
        <Progress value={deal.probability} tone={sm.color} height={3} />
      </div>
      <div className="mt-1.5 flex items-center justify-between text-[9.5px]">
        <span className="text-muted-ink">{deal.probability}% likely</span>
        <span className="flex items-center gap-1" style={{ color: overdue ? '#ef4444' : 'var(--muted)' }}>
          <CalendarClock size={9} /> {dateShort(deal.deadline)}
        </span>
      </div>
    </div>
  );
}
