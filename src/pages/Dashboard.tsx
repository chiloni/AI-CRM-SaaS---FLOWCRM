import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight, Briefcase, CalendarClock, CircleDollarSign, FileWarning, Plus, Sparkles, TrendingUp, UserPlus, Users,
} from 'lucide-react';
import { useStore } from '../lib/store';
import { metrics } from '../lib/metrics';
import { AreaChart, BarChart, Donut, HorizontalBars } from '../components/charts';
import { Avatar, Badge, Card, PageHeader, Progress, SectionTitle, Stat } from '../components/ui';
import { PLANS, compactMoney, dateShort, money, pct, stageMeta, statusTone, timeAgo, timeOnly } from '../lib/utils';

export default function Dashboard() {
  const { data, user } = useStore();
  const nav = useNavigate();
  const m = useMemo(() => metrics(data), [data]);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const firstName = user?.name.split(' ')[0] ?? 'there';
  const revenueSeries = m.revenue.map((r) => ({ label: r.month, value: r.revenue }));
  const expenseSeries = m.revenue.map((r) => r.expenses);

  const topDeals = [...m.activeDeals].sort((a, b) => b.value - a.value).slice(0, 4);
  const stageBars = m.byStage.filter((s) => s.id !== 'lost').map((s) => ({ id: s.id, label: s.label.split(' ')[0], value: s.value }));

  return (
    <div className="animate-fade-up">
      <PageHeader
        title={`${greeting}, ${firstName}`}
        subtitle={`${data.settings.company} · ${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}`}
        actions={
          <>
            <button className="btn btn-ghost" onClick={() => nav('/customers?new=1')}>
              <UserPlus size={15} /> Add customer
            </button>
            <button className="btn btn-primary" onClick={() => nav('/pipeline?new=1')}>
              <Plus size={15} /> New deal
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Total customers" value={m.totalCustomers} sub={`${m.activeCustomers} active accounts`} icon={<Users size={15} />} trend={{ value: 8.2 }} />
        <Stat label="New leads" value={m.newLeads.length} sub="last 30 days" icon={<TrendingUp size={15} />} tone="#12b76a" trend={{ value: 12.5 }} />
        <Stat label="Active deals" value={m.openDealCount} sub={`${compactMoney(m.pipelineValue)} in pipeline`} icon={<Briefcase size={15} />} tone="#a855f7" trend={{ value: 4.1 }} />
        <Stat label="Revenue collected" value={compactMoney(m.paidRevenue)} sub="from paid invoices" icon={<CircleDollarSign size={15} />} tone="#f59e0b" trend={{ value: m.growth }} />
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-4">
            <div>
              <h2 className="text-[13px] font-semibold text-soft">Revenue overview</h2>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-[24px] font-bold text-body" style={{ fontFamily: 'var(--font-display)' }}>{money(m.revenue[m.revenue.length - 1].revenue)}</span>
                <span className="rounded-md px-1.5 py-0.5 text-[10px] font-bold" style={{ color: '#12b76a', background: 'rgba(18,183,106,0.12)' }}>
                  ▲ {pct(m.growth)}
                </span>
                <span className="text-[11px] text-muted-ink">vs last month</span>
              </div>
            </div>
            <div className="flex items-center gap-3 text-[10.5px] text-muted-ink">
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-4 rounded-full" style={{ background: 'var(--accent)' }} /> Revenue</span>
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-4 rounded-full" style={{ background: '#12b76a' }} /> Expenses</span>
            </div>
          </div>
          <div className="px-2 pb-3 pt-1">
            <AreaChart data={revenueSeries} secondary={expenseSeries} seriesLabel="Revenue" height={268} />
          </div>
          <div className="grid grid-cols-3 divide-x border-t" style={{ borderColor: 'var(--border)' }}>
            {[
              { label: 'Avg deal size', value: compactMoney(m.avgDeal) },
              { label: 'Weighted pipeline', value: compactMoney(m.weightedPipeline) },
              { label: 'Team expenses', value: compactMoney(m.expensesTotal) },
            ].map((s) => (
              <div key={s.label} className="px-4 py-3">
                <p className="text-[10px] uppercase tracking-wider text-muted-ink">{s.label}</p>
                <p className="mt-0.5 text-[14px] font-semibold text-body">{s.value}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <SectionTitle
            title="Sales performance"
            action={<Link to="/pipeline" className="text-[10.5px] font-semibold" style={{ color: 'var(--accent)' }}>Open pipeline</Link>}
          />
          <div className="px-5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-muted-ink">Deals per month</span>
              <span className="font-semibold text-body">{m.revenue[m.revenue.length - 1].deals} this month</span>
            </div>
            <div className="mt-2">
              <BarChart data={m.revenue.map((r) => ({ label: r.month, value: r.deals * 1000 }))} height={132} color="#a855f7" />
            </div>
          </div>
          <div className="mt-2 border-t px-5 py-4" style={{ borderColor: 'var(--border)' }}>
            <HorizontalBars
              rows={stageBars.map((s) => ({ label: s.label, value: s.value, color: stageMeta(s.id).color }))}
            />
          </div>
        </Card>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[13px] font-semibold text-soft">Conversion rate</h2>
            <span className="chip">{m.winRate >= 50 ? 'Healthy' : 'Needs work'}</span>
          </div>
          <div className="mt-4 flex items-center gap-4">
            <Donut
              segments={[
                { label: 'Won', value: data.deals.filter((d) => d.stage === 'won').length, color: '#12b76a' },
                { label: 'Lost', value: data.deals.filter((d) => d.stage === 'lost').length, color: '#ef4444' },
                { label: 'Open', value: m.openDealCount, color: 'var(--accent)' },
              ]}
              centerValue={pct(m.winRate, 0)}
              centerLabel="win rate"
              size={132}
            />
            <div className="flex-1 space-y-2.5 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-muted-ink"><span className="h-1.5 w-1.5 rounded-full" style={{ background: '#12b76a' }} /> Won</span>
                <span className="font-semibold text-body">{money(m.wonValue)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-muted-ink"><span className="h-1.5 w-1.5 rounded-full" style={{ background: 'var(--accent)' }} /> Open</span>
                <span className="font-semibold text-body">{m.openDealCount} deals</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-muted-ink"><span className="h-1.5 w-1.5 rounded-full" style={{ background: '#ef4444' }} /> Lost</span>
                <span className="font-semibold text-body">{data.deals.filter((d) => d.stage === 'lost').length} deals</span>
              </div>
              <div className="rounded-lg px-2.5 py-2" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
                <p className="text-[10px] font-medium leading-snug">Win rate is up 6.4 pts vs last quarter.</p>
              </div>
            </div>
          </div>
        </Card>

        <Card>
          <SectionTitle
            title="Outstanding invoices"
            action={<Link to="/invoices" className="text-[10.5px] font-semibold" style={{ color: 'var(--accent)' }}>View all</Link>}
          />
          <div className="px-5 pb-2">
            <div className="flex items-end justify-between">
              <p className="text-[22px] font-bold text-body" style={{ fontFamily: 'var(--font-display)' }}>{money(m.outstanding)}</p>
              <span className="flex items-center gap-1 text-[10.5px] font-semibold" style={{ color: '#ef4444' }}>
                <FileWarning size={11} /> {m.overdue.length} overdue
              </span>
            </div>
          </div>
          <div className="mt-1 divide-y" style={{ borderColor: 'var(--border)' }}>
            {data.invoices.filter((i) => i.status !== 'paid').slice(0, 4).map((inv) => {
              const c = data.customers.find((x) => x.id === inv.customerId);
              const tone = statusTone(inv.status);
              return (
                <div key={inv.id} className="flex items-center gap-3 px-5 py-2.5">
                  <Avatar name={c?.name ?? 'Customer'} color={tone.color} size={26} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11.5px] font-medium text-body">{c?.company}</p>
                    <p className="text-[10px] text-muted-ink">{inv.number} · due {dateShort(inv.dueDate)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11.5px] font-semibold text-body">{money(inv.items.reduce((s, i) => s + i.qty * i.rate, 0))}</p>
                    <Badge tone={tone}>{inv.status}</Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <SectionTitle title="Upcoming appointments" action={<CalendarClock size={13} className="text-muted-ink" />} />
          <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {m.upcoming.slice(0, 4).map((a) => {
              const c = data.customers.find((x) => x.id === a.customerId);
              const owner = data.members.find((x) => x.id === a.ownerId);
              return (
                <div key={a.id} className="flex items-start gap-3 px-5 py-2.5">
                  <div className="w-11 shrink-0 rounded-lg py-1 text-center" style={{ background: 'var(--accent-soft)' }}>
                    <p className="text-[9px] font-bold uppercase" style={{ color: 'var(--accent)' }}>{dateShort(a.start).split(' ')[0]}</p>
                    <p className="text-[13px] font-bold leading-tight" style={{ color: 'var(--accent)' }}>{new Date(a.start).getDate()}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11.5px] font-medium text-body">{a.title}</p>
                    <p className="text-[10px] text-muted-ink">{timeOnly(a.start)} · {a.durationMin} min · {c?.company}</p>
                  </div>
                  <Avatar name={owner?.name ?? 'Team'} color={owner?.color} size={24} />
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <SectionTitle title="Recent activity" action={<Link to="/team" className="text-[10.5px] font-semibold" style={{ color: 'var(--accent)' }}>Team history</Link>} />
          <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {data.activities.slice(0, 7).map((a) => {
              const actor = data.members.find((x) => x.id === a.actorId);
              return (
                <div key={a.id} className="flex items-start gap-3 px-5 py-2.5">
                  <Avatar name={actor?.name ?? 'System'} color={actor?.color} size={28} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11.5px] leading-snug text-soft">
                      <span className="font-semibold text-body">{actor?.name}</span> {a.message}
                    </p>
                    <p className="mt-0.5 text-[10px] text-muted-ink">{timeAgo(a.at)}</p>
                  </div>
                  <span className="chip capitalize">{a.kind}</span>
                </div>
              );
            })}
          </div>
        </Card>

        <div className="space-y-3">
          <Card>
            <SectionTitle title="Largest open deals" action={<Briefcase size={13} className="text-muted-ink" />} />
            <div className="space-y-3 px-5 pb-4">
              {topDeals.map((d) => {
                const owner = data.members.find((x) => x.id === d.ownerId);
                const sm = stageMeta(d.stage);
                return (
                  <div key={d.id}>
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-[11.5px] font-medium text-body">{d.title}</p>
                      <span className="shrink-0 text-[11.5px] font-semibold text-body">{money(d.value)}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <Progress value={d.probability} tone={sm.color} height={4} />
                      <span className="shrink-0 text-[9.5px] uppercase tracking-wide" style={{ color: sm.color }}>{sm.label}</span>
                    </div>
                    <p className="mt-1 text-[9.5px] text-muted-ink">{owner?.name} · closes {dateShort(d.deadline)}</p>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="flex items-start gap-3 p-4" style={{ background: 'linear-gradient(135deg, rgba(47,107,255,0.14), transparent)' }}>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: 'var(--accent)', color: '#fff' }}>
                <Sparkles size={16} />
              </div>
              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-body">Flow AI has 3 ideas</p>
                <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted-ink">
                  {m.staleFollowUps.length} follow-ups are stale and {m.overdue.length} invoices are overdue. Ask Flow AI to plan your week.
                </p>
                <Link to="/ai" className="mt-2 inline-flex items-center gap-1 text-[10.5px] font-semibold" style={{ color: 'var(--accent)' }}>
                  Open assistant <ArrowUpRight size={11} />
                </Link>
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold text-soft">Plan usage</p>
              <Link to="/billing" className="text-[10px] font-semibold" style={{ color: 'var(--accent)' }}>{PLANS[data.subscription.plan].name}</Link>
            </div>
            <div className="mt-3 space-y-2.5">
              {[
                { label: 'AI credits', used: data.aiUsage.creditsUsed, max: PLANS[data.subscription.plan].limits.aiCredits },
                { label: 'Customers', used: data.customers.length, max: PLANS[data.subscription.plan].limits.customers },
                { label: 'Seats', used: data.members.length, max: PLANS[data.subscription.plan].limits.seats },
              ].map((u) => (
                <div key={u.label}>
                  <div className="mb-1 flex justify-between text-[10px] text-muted-ink">
                    <span>{u.label}</span>
                    <span>{u.used} / {u.max >= 1000000 ? '∞' : u.max}</span>
                  </div>
                  <Progress value={u.used} max={Math.min(u.max, 1000000)} height={4} />
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
