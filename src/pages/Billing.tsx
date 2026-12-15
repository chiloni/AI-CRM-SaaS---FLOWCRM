import React, { useEffect, useState } from 'react';
import { BadgeCheck, Check, CreditCard, Loader2, Lock, Receipt, ShieldCheck, Sparkles } from 'lucide-react';
import { useStore } from '../lib/store';
import { Badge, Card, Field, Modal, PageHeader, Progress, SectionTitle } from '../components/ui';
import { PLANS, PLAN_ORDER, dateFull, money, statusTone } from '../lib/utils';
import type { PlanId } from '../lib/types';

export default function Billing() {
  const { data, user, can, changePlan, setPaymentMethod, toast, usage } = useStore();
  const sub = data.subscription;
  const plan = PLANS[sub.plan];
  const [busyPlan, setBusyPlan] = useState<PlanId | null>(null);
  const [notice, setNotice] = useState<{ tone: 'info' | 'error'; text: string } | null>(null);
  const [pmOpen, setPmOpen] = useState(false);
  const [card, setCard] = useState({ name: user?.name ?? '', number: '', exp: '', cvc: '' });
  const [pmError, setPmError] = useState('');
  const [stripe, setStripe] = useState<{ configured: boolean } | null>(null);

  useEffect(() => {
    fetch('/api/billing/health')
      .then((r) => r.json())
      .then(setStripe)
      .catch(() => setStripe({ configured: false }));
  }, []);

  async function choosePlan(next: PlanId) {
    if (next === sub.plan) return;
    if (!can('billing.manage')) {
      setNotice({ tone: 'error', text: 'Only owners and admins can change the plan.' });
      return;
    }
    setBusyPlan(next);
    setNotice(null);
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: next, email: user?.email }),
      });
      const body = await res.json().catch(() => null);
      if (res.ok && body?.url) {
        window.location.href = body.url;
        return;
      }
      if (body?.code === 'billing_not_configured') {
        changePlan(next);
        setNotice({
          tone: 'info',
          text: `Stripe is not connected on this server, so the ${PLANS[next].name} plan was applied to this demo workspace only. Add STRIPE_SECRET_KEY and the plan price IDs to charge cards for real.`,
        });
      } else {
        setNotice({ tone: 'error', text: body?.message ?? 'Could not start checkout. Try again.' });
      }
    } catch {
      changePlan(next);
      setNotice({ tone: 'info', text: 'The payment provider was unreachable, so the plan was applied in demo mode only.' });
    } finally {
      setBusyPlan(null);
    }
  }

  function saveCard() {
    setPmError('');
    const digits = card.number.replace(/\s/g, '');
    if (digits.length < 12 || !card.exp || card.cvc.length < 3) {
      setPmError('Enter a card number, expiry and CVC.');
      return;
    }
    const brand = digits.startsWith('4') ? 'Visa' : digits.startsWith('5') ? 'Mastercard' : digits.startsWith('3') ? 'Amex' : 'Card';
    setPaymentMethod({ brand, last4: digits.slice(-4), exp: card.exp });
    toast('Payment method updated for this workspace.', 'success');
    setPmOpen(false);
    setCard({ name: user?.name ?? '', number: '', exp: '', cvc: '' });
  }

  const usageRows = [
    { label: 'Customers', used: usage.customers, max: plan.limits.customers },
    { label: 'Seats', used: usage.seats, max: plan.limits.seats },
    { label: 'AI credits', used: usage.aiCredits, max: plan.limits.aiCredits },
    { label: 'Automations', used: usage.automations, max: plan.limits.automations },
  ];

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Billing & plans"
        subtitle="Manage your subscription, seats and invoices."
        actions={<Badge tone={statusTone(sub.status)}>{sub.status}</Badge>}
      />

      {notice && (
        <div
          className="mb-3 rounded-xl px-4 py-3 text-[11.5px] leading-relaxed"
          style={{
            background: notice.tone === 'error' ? 'rgba(239,68,68,0.08)' : 'var(--accent-soft)',
            border: `1px solid ${notice.tone === 'error' ? 'rgba(239,68,68,0.3)' : 'var(--accent)'}`,
            color: notice.tone === 'error' ? '#ef4444' : 'var(--accent)',
          }}
        >
          {notice.text}
        </div>
      )}

      <div className="grid gap-3 lg:grid-cols-[1fr_340px]">
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-3 p-5" style={{ background: 'linear-gradient(120deg, rgba(47,107,255,0.14), transparent 70%)' }}>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-ink">Current plan</p>
              <div className="mt-1 flex items-center gap-2">
                <h2 className="text-[24px] font-bold text-body" style={{ fontFamily: 'var(--font-display)' }}>{plan.name}</h2>
                <BadgeCheck size={17} style={{ color: 'var(--accent)' }} />
              </div>
              <p className="mt-0.5 text-[11.5px] text-muted-ink">{plan.tagline}</p>
            </div>
            <div className="text-right">
              <p className="text-[24px] font-bold text-body" style={{ fontFamily: 'var(--font-display)' }}>${plan.price}<span className="text-[12px] font-normal text-muted-ink">/mo</span></p>
              <p className="text-[10.5px] text-muted-ink">renews {dateFull(sub.renewsAt)}</p>
            </div>
          </div>
          <div className="grid gap-4 border-t p-5 sm:grid-cols-2" style={{ borderColor: 'var(--border)' }}>
            {usageRows.map((u) => (
              <div key={u.label}>
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className="text-soft">{u.label}</span>
                  <span className="text-muted-ink">{u.used} / {u.max >= 1000000 ? '∞' : u.max}</span>
                </div>
                <Progress value={u.used} max={Math.min(u.max, 1000000)} tone={u.used / u.max > 0.85 ? '#f59e0b' : 'var(--accent)'} />
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t px-5 py-3.5" style={{ borderColor: 'var(--border)' }}>
            <span className="text-[10.5px] text-muted-ink">Member since {dateFull(sub.startedAt)} · {sub.seats} seats billed</span>
            <span className="ml-auto flex items-center gap-1 text-[10px] text-muted-ink">
              <ShieldCheck size={11} /> PCI handled by {stripe?.configured ? 'Stripe' : 'the payment provider'}
            </span>
          </div>
        </Card>

        <Card>
          <SectionTitle title="Payment method" action={<CreditCard size={13} className="text-muted-ink" />} />
          <div className="px-5 pb-4">
            {sub.paymentMethod ? (
              <div className="rounded-xl p-3.5" style={{ background: 'linear-gradient(135deg, #0b1b33, #142c4d)', color: '#fff' }}>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-widest text-[#8fa6c4]">{sub.paymentMethod.brand}</span>
                  <Lock size={12} className="text-[#8fa6c4]" />
                </div>
                <p className="mt-4 font-mono text-[13px] tracking-widest">•••• •••• •••• {sub.paymentMethod.last4}</p>
                <div className="mt-2 flex items-center justify-between text-[10px] text-[#8fa6c4]">
                  <span>{user?.name}</span>
                  <span>exp {sub.paymentMethod.exp}</span>
                </div>
              </div>
            ) : (
              <p className="text-[11px] text-muted-ink">No card on file.</p>
            )}
            <button className="btn btn-ghost btn-sm mt-3 w-full" onClick={() => setPmOpen(true)}>Update card</button>
            <p className="mt-2 text-[10px] leading-relaxed text-muted-ink">
              Card data is tokenized by the payment provider. This demo stores only the brand and last four digits.
            </p>
          </div>
        </Card>
      </div>

      <div className="mt-5">
        <div className="mb-3 flex items-end justify-between">
          <div>
            <h2 className="text-[15px] font-semibold text-body">Change plan</h2>
            <p className="text-[11px] text-muted-ink">Your limits and AI credits update immediately.</p>
          </div>
          <span className="chip"><Sparkles size={10} /> {data.aiUsage.creditsUsed} credits used this month</span>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {PLAN_ORDER.map((id) => {
            const p = PLANS[id];
            const current = id === sub.plan;
            return (
              <Card
                key={id}
                className="relative flex flex-col p-5"
                style={p.highlight ? { borderColor: 'var(--accent)', boxShadow: '0 0 0 1px var(--accent), var(--shadow)' } : undefined}
              >
                {p.highlight && !current && (
                  <span className="absolute -top-2.5 left-5 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white" style={{ background: 'var(--accent)' }}>
                    Most popular
                  </span>
                )}
                {current && (
                  <span className="absolute -top-2.5 right-5 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider" style={{ background: 'var(--card-3)', color: 'var(--muted)' }}>
                    Current
                  </span>
                )}
                <p className="text-[13px] font-semibold text-body">{p.name}</p>
                <p className="mt-0.5 text-[10.5px] text-muted-ink">{p.tagline}</p>
                <p className="mt-3 text-[26px] font-bold text-body" style={{ fontFamily: 'var(--font-display)' }}>
                  ${p.price}<span className="text-[11px] font-normal text-muted-ink">/mo</span>
                </p>
                <ul className="mt-3 flex-1 space-y-1.5">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-1.5 text-[11px] text-soft">
                      <Check size={12} className="mt-0.5 shrink-0" style={{ color: '#12b76a' }} /> {f}
                    </li>
                  ))}
                </ul>
                <button
                  className={current ? 'btn btn-ghost mt-4' : p.highlight ? 'btn btn-primary mt-4' : 'btn btn-soft mt-4'}
                  disabled={current || busyPlan !== null}
                  onClick={() => choosePlan(id)}
                >
                  {busyPlan === id ? <Loader2 size={14} className="animate-spin" /> : null}
                  {current ? 'Current plan' : busyPlan === id ? 'Starting checkout…' : `Switch to ${p.name}`}
                </button>
              </Card>
            );
          })}
        </div>
      </div>

      <Card className="mt-5 overflow-hidden">
        <SectionTitle title="Billing history" action={<Receipt size={13} className="text-muted-ink" />} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left">
            <thead>
              <tr style={{ background: 'var(--card-2)' }}>
                {['Invoice', 'Date', 'Plan', 'Amount', 'Method', 'Status'].map((h) => (
                  <th key={h} className="table-head px-4 py-2.5">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sub.billing.map((b) => (
                <tr key={b.id} className="border-t" style={{ borderColor: 'var(--border)' }}>
                  <td className="px-4 py-2.5 text-[11.5px] font-medium text-body">{b.invoiceNo}</td>
                  <td className="px-4 py-2.5 text-[11.5px] text-muted-ink">{dateFull(b.date)}</td>
                  <td className="px-4 py-2.5 text-[11.5px] capitalize text-soft">{b.plan}</td>
                  <td className="px-4 py-2.5 text-[11.5px] font-semibold text-body">{money(b.amount)}</td>
                  <td className="px-4 py-2.5 text-[11.5px] text-muted-ink">{b.method}</td>
                  <td className="px-4 py-2.5"><Badge tone={statusTone(b.status)}>{b.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={pmOpen}
        onClose={() => setPmOpen(false)}
        title="Update payment method"
        subtitle="Only the brand and last four digits are stored in this workspace."
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setPmOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={saveCard}><Lock size={13} /> Save card</button>
          </>
        }
      >
        <div className="space-y-3.5">
          <Field label="Name on card"><input className="input" value={card.name} onChange={(e) => setCard({ ...card, name: e.target.value })} /></Field>
          <Field label="Card number">
            <input
              className="input font-mono"
              inputMode="numeric"
              placeholder="4242 4242 4242 4242"
              value={card.number}
              onChange={(e) => setCard({ ...card, number: e.target.value.replace(/[^\d ]/g, '').slice(0, 19) })}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Expiry">
              <input className="input" placeholder="08 / 28" value={card.exp} onChange={(e) => setCard({ ...card, exp: e.target.value.slice(0, 7) })} />
            </Field>
            <Field label="CVC">
              <input className="input" inputMode="numeric" placeholder="123" value={card.cvc} onChange={(e) => setCard({ ...card, cvc: e.target.value.replace(/\D/g, '').slice(0, 4) })} />
            </Field>
          </div>
          {pmError && <div className="rounded-lg px-3 py-2 text-[11.5px]" style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444' }}>{pmError}</div>}
          <p className="text-[10px] leading-relaxed text-muted-ink">
            For production, use Stripe Elements or Checkout so card data never touches this app. The server route already
            supports creating a real checkout session when Stripe keys are set.
          </p>
        </div>
      </Modal>
    </div>
  );
}
