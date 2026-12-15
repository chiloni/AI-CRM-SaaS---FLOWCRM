import type { Invoice, PlanId, Role, Stage } from './types';

export const uid = (prefix = 'id') =>
  `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;

export const money = (n: number, currency = 'USD') =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: n % 1 === 0 ? 0 : 2,
  }).format(n);

export const compactMoney = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 }).format(n);

export const num = (n: number) => new Intl.NumberFormat('en-US').format(n);

export const pct = (n: number, digits = 1) => `${n.toFixed(digits)}%`;

export const dateShort = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

export const dateFull = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export const dateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export const timeOnly = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

export function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return dateShort(iso);
}

export function daysBetween(a: string, b = new Date().toISOString()) {
  return Math.floor((new Date(b).getTime() - new Date(a).getTime()) / 86400000);
}

export function inDays(n: number, hour = 10) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

export function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString();
}

export function addDays(iso: string, n: number) {
  const d = new Date(iso);
  d.setDate(d.getDate() + n);
  return d.toISOString();
}

export const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

export const invoiceSubtotal = (inv: Invoice) =>
  inv.items.reduce((sum, i) => sum + i.qty * i.rate, 0);

export const invoiceTotal = (inv: Invoice) =>
  Math.round(invoiceSubtotal(inv) * (1 + inv.taxRate / 100) * 100) / 100;

export const invoiceBalance = (inv: Invoice) => (inv.status === 'paid' ? 0 : invoiceTotal(inv));

export function nextInvoiceNumber(invoices: Invoice[]) {
  const year = new Date().getFullYear();
  const max = invoices.reduce((m, i) => {
    const match = i.number.match(/INV-(\d{4})-(\d+)/);
    return match && Number(match[1]) === year ? Math.max(m, Number(match[2])) : m;
  }, 0);
  return `INV-${year}-${String(max + 1).padStart(4, '0')}`;
}

export type StageMeta = { id: Stage; label: string; color: string; accent: string };

export const STAGES: StageMeta[] = [
  { id: 'new', label: 'New leads', color: '#8b9cff', accent: 'rgba(139,156,255,0.14)' },
  { id: 'contacted', label: 'Contacted', color: '#5a94ff', accent: 'rgba(90,148,255,0.14)' },
  { id: 'qualified', label: 'Qualified', color: '#38bdf8', accent: 'rgba(56,189,248,0.14)' },
  { id: 'proposal', label: 'Proposal sent', color: '#22d3ee', accent: 'rgba(34,211,238,0.14)' },
  { id: 'negotiation', label: 'Negotiation', color: '#f59e0b', accent: 'rgba(245,158,11,0.14)' },
  { id: 'won', label: 'Won', color: '#12b76a', accent: 'rgba(18,183,106,0.14)' },
  { id: 'lost', label: 'Lost', color: '#ef4444', accent: 'rgba(239,68,68,0.14)' },
];

export const stageMeta = (id: Stage) => STAGES.find((s) => s.id === id) ?? STAGES[0];

export const OPEN_STAGES: Stage[] = ['new', 'contacted', 'qualified', 'proposal', 'negotiation'];

export const ROLE_LABEL: Record<Role, string> = {
  owner: 'Owner',
  admin: 'Admin',
  manager: 'Manager',
  rep: 'Sales rep',
};

export type Permission =
  | 'customers.view'
  | 'customers.edit'
  | 'customers.delete'
  | 'deals.edit'
  | 'invoices.edit'
  | 'team.manage'
  | 'automations.manage'
  | 'billing.manage'
  | 'ai.use';

export const PERMISSIONS: Record<Role, Permission[]> = {
  owner: [
    'customers.view', 'customers.edit', 'customers.delete', 'deals.edit', 'invoices.edit',
    'team.manage', 'automations.manage', 'billing.manage', 'ai.use',
  ],
  admin: [
    'customers.view', 'customers.edit', 'customers.delete', 'deals.edit', 'invoices.edit',
    'team.manage', 'automations.manage', 'billing.manage', 'ai.use',
  ],
  manager: ['customers.view', 'customers.edit', 'deals.edit', 'invoices.edit', 'automations.manage', 'ai.use'],
  rep: ['customers.view', 'customers.edit', 'deals.edit', 'ai.use'],
};

export const can = (role: Role | undefined, perm: Permission) =>
  !!role && PERMISSIONS[role].includes(perm);

export const PLAN_ORDER: PlanId[] = ['starter', 'professional', 'business'];

export type PlanDef = {
  id: PlanId;
  name: string;
  price: number;
  tagline: string;
  features: string[];
  limits: { customers: number; seats: number; aiCredits: number; automations: number };
  highlight?: boolean;
};

export const PLANS: Record<PlanId, PlanDef> = {
  starter: {
    id: 'starter',
    name: 'Starter',
    price: 29,
    tagline: 'For solo founders getting organised.',
    features: ['250 customers', '3 seats', 'Pipeline + invoicing', '3 automations', '50 Flow AI credits / mo'],
    limits: { customers: 250, seats: 3, aiCredits: 50, automations: 3 },
  },
  professional: {
    id: 'professional',
    name: 'Professional',
    price: 79,
    tagline: 'For growing sales teams that need speed.',
    features: ['2,500 customers', '10 seats', 'Flow AI assistant', '25 automations', '500 Flow AI credits / mo', 'Team performance reports'],
    limits: { customers: 2500, seats: 10, aiCredits: 500, automations: 25 },
    highlight: true,
  },
  business: {
    id: 'business',
    name: 'Business',
    price: 199,
    tagline: 'For scale-ups running the whole revenue engine.',
    features: ['Unlimited customers', '50 seats', 'Advanced automation', 'Unlimited automations', '2,000 Flow AI credits / mo', 'Priority support + audit log'],
    limits: { customers: 1000000, seats: 50, aiCredits: 2000, automations: 1000 },
  },
};

export const AUTOMATION_TRIGGERS = [
  { id: 'lead-created', label: 'New lead created', hint: 'Notify the owner and start a follow-up sequence.' },
  { id: 'deal-stage', label: 'Deal changes stage', hint: 'Alert the team when a deal moves or is won.' },
  { id: 'invoice-overdue', label: 'Invoice becomes overdue', hint: 'Send a payment reminder to the customer.' },
  { id: 'appointment-soon', label: 'Appointment in 24 hours', hint: 'Remind the rep and the customer.' },
  { id: 'followup-stale', label: 'No contact for 7 days', hint: 'Create a follow-up task for the owner.' },
] as const;

export const statusTone = (status: string) => {
  switch (status) {
    case 'paid':
    case 'won':
    case 'active':
    case 'customer':
      return { color: '#12b76a', bg: 'rgba(18,183,106,0.12)' };
    case 'sent':
    case 'contacted':
      return { color: '#2f6bff', bg: 'rgba(47,107,255,0.12)' };
    case 'draft':
    case 'new':
    case 'invited':
    case 'trialing':
      return { color: '#8b9cff', bg: 'rgba(139,156,255,0.14)' };
    case 'overdue':
    case 'lost':
    case 'past_due':
    case 'churned':
      return { color: '#ef4444', bg: 'rgba(239,68,68,0.12)' };
    case 'pending':
      return { color: '#f59e0b', bg: 'rgba(245,158,11,0.14)' };
    default:
      return { color: '#8ea0ba', bg: 'rgba(142,160,186,0.14)' };
  }
};

export const clsx = (...parts: (string | false | null | undefined)[]) =>
  parts.filter(Boolean).join(' ');
