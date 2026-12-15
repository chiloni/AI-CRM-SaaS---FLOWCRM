import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle, Bot, Building2, Check, Copy, FileText, Loader2, Mail, RefreshCw,
  Send, Sparkles, Target, TrendingUp, Wand2,
} from 'lucide-react';
import { useStore } from '../lib/store';
import { metrics } from '../lib/metrics';
import { Avatar, Card, PageHeader, Progress } from '../components/ui';
import { AIError, checkAIHealth, runAI, type AITaskId } from '../lib/ai-client';
import { PLANS, dateFull, money, timeAgo } from '../lib/utils';

const TASKS: { id: AITaskId; label: string; description: string; icon: React.ReactNode; needsCustomer: boolean }[] = [
  { id: 'follow-up-email', label: 'Follow-up email', description: 'Write a professional follow-up with a next step.', icon: <Mail size={14} />, needsCustomer: true },
  { id: 'summarize', label: 'Summarise account', description: 'Condense the relationship into what matters.', icon: <FileText size={14} />, needsCustomer: true },
  { id: 'next-actions', label: 'Next best actions', description: 'Get a prioritised plan for the account.', icon: <Target size={14} />, needsCustomer: true },
  { id: 'proposal', label: 'Draft proposal', description: 'Turn context into a scoped sales proposal.', icon: <Wand2 size={14} />, needsCustomer: true },
  { id: 'performance', label: 'Performance summary', description: 'Weekly business update for leadership.', icon: <TrendingUp size={14} />, needsCustomer: false },
  { id: 'overdue', label: 'Overdue follow-ups', description: 'Find what is slipping and what to do next.', icon: <AlertTriangle size={14} />, needsCustomer: false },
];

export default function FlowAI() {
  const { data, user, toast, recordAIUse, addAIMessage, clearAI } = useStore();
  const [task, setTask] = useState<AITaskId>('follow-up-email');
  const [customerId, setCustomerId] = useState<string>(data.customers[0]?.id ?? '');
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; code: string } | null>(null);
  const [health, setHealth] = useState<{ configured: boolean; model?: string } | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const m = useMemo(() => metrics(data), [data]);
  const plan = PLANS[data.subscription.plan];
  const creditsLeft = Math.max(0, plan.limits.aiCredits - data.aiUsage.creditsUsed);
  const activeTask = TASKS.find((t) => t.id === task)!;
  const customer = data.customers.find((c) => c.id === customerId);

  useEffect(() => {
    checkAIHealth().then(setHealth);
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [data.aiMessages.length, busy]);

  function buildContext() {
    const lines: string[] = [];
    if (['performance'].includes(task)) {
      lines.push(`Company: ${data.settings.company}. Current month revenue: ${money(m.revenue[m.revenue.length - 1].revenue)} (${m.growth.toFixed(1)}% vs last month).`);
      lines.push(`Customers: ${m.totalCustomers} total, ${m.activeCustomers} active, ${m.newLeads.length} new leads in 30 days.`);
      lines.push(`Pipeline: ${m.openDealCount} open deals worth ${money(m.pipelineValue)}; weighted forecast ${money(m.weightedPipeline)}; win rate ${m.winRate.toFixed(0)}%.`);
      lines.push(`Finance: ${money(m.paidRevenue)} collected from paid invoices; ${money(m.outstanding)} outstanding across ${m.outstandingCount} invoices; ${m.overdue.length} overdue worth ${money(m.overdueTotal)}.`);
      lines.push(`Team performance:`);
      m.team.forEach((t) => lines.push(`- ${t.member.name} (${t.member.role}): ${t.openDeals} open deals, ${money(t.pipeline)} pipeline, ${t.wonDeals} won worth ${money(t.wonValue)}.`));
      lines.push(`Top accounts by value: ${m.topCustomers.map((c) => `${c.company} (${money(c.lifetimeValue)})`).join(', ')}.`);
      lines.push(`Biggest open deals: ${[...m.activeDeals].sort((a, b) => b.value - a.value).slice(0, 4).map((d) => `${d.title} — ${money(d.value)}, ${d.probability}%`).join('; ')}.`);
    }
    if (task === 'overdue') {
      lines.push(`Today is ${dateFull(new Date().toISOString())}.`);
      lines.push('Overdue invoices:');
      m.overdue.forEach((inv) => {
        const c = data.customers.find((x) => x.id === inv.customerId);
        lines.push(`- ${inv.number} · ${c?.company} (${c?.name}) · ${money(inv.items.reduce((s, i) => s + i.qty * i.rate, 0))} · due ${dateFull(inv.dueDate)}`);
      });
      if (m.overdue.length === 0) lines.push('- none');
      lines.push('Customers with no contact for more than 7 days:');
      m.staleFollowUps.forEach((c) => {
        const deals = data.deals.filter((d) => d.customerId === c.id && !['won', 'lost'].includes(d.stage));
        lines.push(`- ${c.name} · ${c.company} · ${c.status} · last contact ${timeAgo(c.lastContactAt)} · owner ${data.members.find((x) => x.id === c.ownerId)?.name} · open deals: ${deals.map((d) => `${d.title} (${money(d.value)})`).join(', ') || 'none'}`);
      });
      if (m.staleFollowUps.length === 0) lines.push('- none');
    }
    const activeCustomer = customer;
    if (activeCustomer && activeTask.needsCustomer) {
      const customer = activeCustomer;
      const owner = data.members.find((x) => x.id === customer.ownerId);
      const deals = data.deals.filter((d) => d.customerId === customer.id);
      const invoices = data.invoices.filter((i) => i.customerId === customer.id);
      lines.push(`Account: ${customer.name}, ${customer.company} (${customer.segment}, ${customer.status}), based in ${customer.location || 'unknown'}.`);
      lines.push(`Owner: ${owner?.name ?? 'unassigned'}. Client since ${dateFull(customer.createdAt)}. Lifetime value ${money(customer.lifetimeValue)}. Last contact ${timeAgo(customer.lastContactAt)}.`);
      lines.push(`Tags: ${customer.tags.join(', ') || 'none'}.`);
      if (customer.interactions.length) {
        lines.push('Recent interactions:');
        customer.interactions.slice(0, 6).forEach((i) => lines.push(`- ${i.type} · ${dateFull(i.at)} · ${i.summary}`));
      }
      if (customer.notes.length) {
        lines.push('Internal notes:');
        customer.notes.slice(0, 5).forEach((n) => lines.push(`- ${n.body}`));
      }
      if (deals.length) {
        lines.push('Deals:');
        deals.forEach((d) => lines.push(`- ${d.title} · ${money(d.value)} · stage ${d.stage} · ${d.probability}% · closes ${dateFull(d.deadline)}${d.notes ? ` · notes: ${d.notes}` : ''}`));
      }
      if (invoices.length) {
        lines.push('Invoices:');
        invoices.forEach((i) => lines.push(`- ${i.number} · ${i.status} · ${money(i.items.reduce((s, x) => s + x.qty * x.rate, 0))} · due ${dateFull(i.dueDate)}`));
      }
      const upcoming = data.appointments.filter((a) => a.customerId === customer.id);
      if (upcoming.length) lines.push(`Upcoming meetings: ${upcoming.map((a) => `${a.title} on ${dateFull(a.start)}`).join('; ')}.`);
    }
    return lines.join('\n');
  }

  async function generate() {
    if (busy) return;
    setError(null);
    if (creditsLeft <= 0) {
      setError({ message: `You have used all ${plan.limits.aiCredits} Flow AI credits this month. Upgrade your plan to keep going.`, code: 'no_credits' });
      return;
    }
    if (activeTask.needsCustomer && !customer) {
      setError({ message: 'Choose a customer to give the assistant context.', code: 'no_customer' });
      return;
    }
    const ctxCustomer = customer;
    if (activeTask.needsCustomer && ctxCustomer && !ctxCustomer.interactions.length && !ctxCustomer.notes.length && !prompt.trim()) {
      setError({ message: 'This account has no activity yet. Add a note or give the assistant an instruction below.', code: 'no_context' });
      return;
    }

    const label = `${activeTask.label}${activeTask.needsCustomer && customer ? ` · ${customer.company}` : ''}`;
    addAIMessage({ role: 'user', content: prompt.trim() ? `${label}\n${prompt.trim()}` : label, task: activeTask.label });
    setBusy(true);
    try {
      const history = data.aiMessages.slice(-4).map((msg) => ({ role: msg.role, content: msg.content }));
      const res = await runAI({
        task,
        customerName: activeTask.needsCustomer && customer ? `${customer.name} (${customer.company})` : undefined,
        context: buildContext(),
        prompt: prompt.trim() || undefined,
        history,
      });
      addAIMessage({ role: 'assistant', content: res.text, task: activeTask.label, tokens: res.tokens });
      recordAIUse(res.tokens, activeTask.label);
      setPrompt('');
    } catch (err) {
      const e = err as AIError;
      setError({ message: e.message || 'Something went wrong.', code: e.code ?? 'unknown' });
    } finally {
      setBusy(false);
    }
  }

  function copy(id: string, text: string) {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(id);
      toast('Copied to clipboard.', 'info');
      window.setTimeout(() => setCopied(null), 1800);
    });
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Flow AI"
        subtitle="Your business assistant. It reads the CRM context you choose and writes the next step."
        actions={
          <>
            <span className="chip" style={{ color: health?.configured ? '#12b76a' : '#f59e0b', background: health?.configured ? 'rgba(18,183,106,0.12)' : 'rgba(245,158,11,0.12)', borderColor: 'transparent' }}>
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: health?.configured ? '#12b76a' : '#f59e0b' }} />
              {health === null ? 'Checking connection…' : health.configured ? `Live · ${health.model}` : 'Not connected'}
            </span>
            {data.aiMessages.length > 0 && (
              <button className="btn btn-ghost btn-sm" onClick={() => { clearAI(); toast('Conversation cleared.', 'info'); }}>Clear</button>
            )}
          </>
        }
      />

      {health && !health.configured && (
        <Card className="mb-3 flex flex-wrap items-start gap-3 p-4" style={{ borderColor: 'rgba(245,158,11,0.4)', background: 'linear-gradient(120deg, rgba(245,158,11,0.09), transparent)' }}>
          <AlertTriangle size={18} className="mt-0.5 shrink-0" style={{ color: '#f59e0b' }} />
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-semibold text-body">Flow AI needs an API key on the server</p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-soft">
              Add <code className="rounded px-1 py-0.5" style={{ background: 'var(--card-3)' }}>AI_API_KEY</code> (optionally{' '}
              <code className="rounded px-1 py-0.5" style={{ background: 'var(--card-3)' }}>AI_BASE_URL</code> and{' '}
              <code className="rounded px-1 py-0.5" style={{ background: 'var(--card-3)' }}>AI_MODEL</code>) to the server environment, then restart.
              Requests go through <code className="rounded px-1 py-0.5" style={{ background: 'var(--card-3)' }}>/api/ai</code> so the key never reaches the browser.
              Answers here are never faked — until a key is set, generation returns a real error.
            </p>
          </div>
        </Card>
      )}

      <div className="grid gap-3 lg:grid-cols-[1fr_320px]">
        <Card className="flex min-h-[560px] flex-col overflow-hidden">
          <div className="flex items-center gap-3 border-b px-4 py-3" style={{ borderColor: 'var(--border)' }}>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: 'var(--accent)', color: '#fff' }}>
              <Bot size={16} />
            </div>
            <div>
              <p className="text-[12.5px] font-semibold text-body">Flow AI</p>
              <p className="text-[10px] text-muted-ink">Connected to your CRM · {creditsLeft} credits left</p>
            </div>
            <span className="ml-auto chip">{data.aiMessages.length} messages</span>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4" style={{ maxHeight: 520 }}>
            {data.aiMessages.length === 0 && !busy && (
              <div className="flex h-full flex-col items-center justify-center py-10 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
                  <Sparkles size={20} />
                </div>
                <p className="text-[13px] font-semibold text-body">Ask Flow AI about your business</p>
                <p className="mt-1 max-w-sm text-[11.5px] leading-relaxed text-muted-ink">
                  Pick a task on the right, choose an account, and generate. The assistant uses real CRM data and a live AI model.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                  {['Draft a follow-up for Northwind', 'Summarise Solstice Health', 'What should I do this week?'].map((s) => (
                    <button key={s} className="chip" onClick={() => setPrompt(s)}>{s}</button>
                  ))}
                </div>
              </div>
            )}

            {data.aiMessages.map((msg) => (
              <div key={msg.id} className={msg.role === 'user' ? 'flex justify-end' : 'flex gap-2.5'}>
                {msg.role === 'assistant' && (
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg" style={{ background: 'var(--accent)', color: '#fff' }}>
                    <Bot size={13} />
                  </div>
                )}
                <div className={msg.role === 'user' ? 'max-w-[85%]' : 'min-w-0 flex-1'}>
                  {msg.role === 'assistant' && msg.task && (
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-ink">{msg.task} · {timeAgo(msg.at)}</p>
                  )}
                  <div
                    className="rounded-xl px-3.5 py-2.5 text-[12px] leading-relaxed"
                    style={
                      msg.role === 'user'
                        ? { background: 'var(--accent)', color: '#fff', whiteSpace: 'pre-line' }
                        : { background: 'var(--card-2)', border: '1px solid var(--border)', color: 'var(--text-2)' }
                    }
                  >
                    {msg.role === 'assistant' ? <RichText text={msg.content} /> : msg.content}
                  </div>
                  {msg.role === 'assistant' && (
                    <div className="mt-1 flex items-center gap-2">
                      <button onClick={() => copy(msg.id, msg.content)} className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-ink hover:text-body">
                        {copied === msg.id ? <Check size={10} /> : <Copy size={10} />} {copied === msg.id ? 'Copied' : 'Copy'}
                      </button>
                      {msg.tokens ? <span className="text-[10px] text-muted-ink">{msg.tokens} tokens</span> : null}
                    </div>
                  )}
                </div>
                {msg.role === 'user' && <Avatar name={user?.name ?? 'You'} color={user?.color} size={26} />}
              </div>
            ))}

            {busy && (
              <div className="flex gap-2.5">
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg" style={{ background: 'var(--accent)', color: '#fff' }}>
                  <Loader2 size={13} className="animate-spin" />
                </div>
                <div className="flex-1 space-y-2 rounded-xl px-3.5 py-3" style={{ background: 'var(--card-2)', border: '1px solid var(--border)' }}>
                  <div className="skeleton h-3 w-3/4" />
                  <div className="skeleton h-3 w-full" />
                  <div className="skeleton h-3 w-5/6" />
                  <p className="pt-1 text-[10px] text-muted-ink">Flow AI is writing with {health?.model ?? 'the live model'}…</p>
                </div>
              </div>
            )}

            {error && (
              <div className="flex gap-2.5">
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg" style={{ background: 'rgba(239,68,68,0.12)', color: '#ef4444' }}>
                  <AlertTriangle size={13} />
                </div>
                <div className="flex-1 rounded-xl px-3.5 py-2.5" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.3)' }}>
                  <p className="text-[12px] font-semibold" style={{ color: '#ef4444' }}>Flow AI could not answer</p>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-soft">{error.message}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <button className="btn btn-ghost btn-sm" onClick={generate} disabled={busy}><RefreshCw size={11} /> Retry</button>
                    {(error.code === 'no_credits' || error.code === 'ai_not_configured') && (
                      <Link to="/billing" className="btn btn-soft btn-sm">View plans</Link>
                    )}
                  </div>
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="border-t px-4 py-3" style={{ borderColor: 'var(--border)' }}>
            <div className="flex items-end gap-2">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) generate();
                }}
                placeholder={`Add an instruction (optional) — e.g. "keep it under 100 words and mention the Q1 discount"`}
                className="textarea max-h-28 min-h-[42px] resize-y"
                rows={1}
              />
              <button className="btn btn-primary h-[42px] shrink-0" onClick={generate} disabled={busy}>
                {busy ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                <span className="hidden sm:inline">{busy ? 'Generating' : 'Generate'}</span>
              </button>
            </div>
            <p className="mt-1.5 text-[10px] text-muted-ink">
              ⌘/Ctrl + Enter to send · 1 credit per generation · {health?.model ? `uses ${health.model}` : 'add an AI model on the server to start'}
            </p>
          </div>
        </Card>

        <div className="space-y-3">
          <Card className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-ink">What should Flow AI do?</p>
            <div className="mt-2.5 space-y-1.5">
              {TASKS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => { setTask(t.id); setError(null); }}
                  className="flex w-full items-start gap-2.5 rounded-xl p-2.5 text-left transition"
                  style={
                    task === t.id
                      ? { background: 'var(--accent-soft)', border: '1px solid var(--accent)' }
                      : { background: 'var(--card-2)', border: '1px solid var(--border)' }
                  }
                >
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md" style={{ background: task === t.id ? 'var(--accent)' : 'var(--card-3)', color: task === t.id ? '#fff' : 'var(--muted)' }}>
                    {t.icon}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[11.5px] font-semibold text-body">{t.label}</span>
                    <span className="block text-[10px] leading-snug text-muted-ink">{t.description}</span>
                  </span>
                </button>
              ))}
            </div>
          </Card>

          {activeTask.needsCustomer && (
            <Card className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-ink">Account context</p>
              <select className="select mt-2" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                {data.customers.map((c) => <option key={c.id} value={c.id}>{c.company} — {c.name}</option>)}
              </select>
              {customer && (
                <div className="mt-2.5 rounded-lg p-2.5" style={{ background: 'var(--card-2)' }}>
                  <p className="flex items-center gap-1.5 text-[10.5px] text-muted-ink">
                    <Building2 size={10} /> {customer.segment} · {customer.status} · {customer.interactions.length} interactions
                  </p>
                  <p className="mt-1 text-[10.5px] text-muted-ink">
                    {data.deals.filter((d) => d.customerId === customer.id).length} deals · {data.invoices.filter((i) => i.customerId === customer.id).length} invoices
                  </p>
                </div>
              )}
            </Card>
          )}

          <Card className="p-4">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-soft">AI credits</span>
              <span className="text-muted-ink">{data.aiUsage.creditsUsed} / {plan.limits.aiCredits}</span>
            </div>
            <div className="mt-2"><Progress value={data.aiUsage.creditsUsed} max={plan.limits.aiCredits} tone={creditsLeft < 5 ? '#ef4444' : 'var(--accent)'} /></div>
            <p className="mt-2 text-[10px] leading-relaxed text-muted-ink">{creditsLeft} left on the {plan.name} plan. Credits reset monthly.</p>
            <div className="mt-2.5 space-y-1.5">
              {data.aiUsage.runs.slice(0, 4).map((r) => (
                <div key={r.id} className="flex items-center justify-between text-[10px] text-muted-ink">
                  <span className="truncate">{r.task}</span>
                  <span>{timeAgo(r.at)}</span>
                </div>
              ))}
            </div>
            <Link to="/billing" className="btn btn-ghost btn-sm mt-3 w-full">Manage plan</Link>
          </Card>

          <Card className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-ink">How it works</p>
            <ul className="mt-2 space-y-1.5 text-[10.5px] leading-relaxed text-muted-ink">
              <li>· Your request goes to a server route, not the browser.</li>
              <li>· Only the selected context is sent — never your full database.</li>
              <li>· Each generation costs one credit and is logged with token usage.</li>
              <li>· Errors are shown as they happen. Nothing is simulated.</li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

function RichText({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1.5" />;
        const bullet = /^([-•*]|\d+\.)\s+/.test(trimmed);
        const clean = trimmed.replace(/^([-•*]|\d+\.)\s+/, '');
        const parts = clean.split(/(\*\*[^*]+\*\*)/g).map((p, j) =>
          p.startsWith('**') && p.endsWith('**') ? (
            <strong key={j} className="font-semibold text-body">{p.slice(2, -2)}</strong>
          ) : (
            <span key={j}>{p.replace(/\*\*/g, '')}</span>
          ),
        );
        return bullet ? (
          <div key={i} className="flex gap-2">
            <span className="mt-[5px] h-1 w-1 shrink-0 rounded-full" style={{ background: 'var(--accent)' }} />
            <p className="flex-1">{parts}</p>
          </div>
        ) : (
          <p key={i}>{parts}</p>
        );
      })}
    </div>
  );
}
