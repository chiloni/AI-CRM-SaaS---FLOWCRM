import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createWorkspace } from './seed';
import type {
  Activity, Appointment, Automation, Customer, Deal, Expense, Invoice, Member,
  PlanId, Role, Stage, Workspace,
} from './types';
import {
  PLANS, can, daysAgo, invoiceTotal, nextInvoiceNumber, uid, type Permission,
} from './utils';
import { supabase } from './supabase';

const STORE_KEY = 'flowcrm.workspace.v1';
const USER_KEY = 'flowcrm.user.v1';

export type Toast = { id: string; message: string; tone: 'success' | 'error' | 'info' };

type AuthUser = { id: string; name: string; email: string; role: Role; color: string; title: string };

export type Store = {
  data: Workspace;
  user: AuthUser | null;
  toasts: Toast[];
  toast: (message: string, tone?: Toast['tone']) => void;
  dismissToast: (id: string) => void;
  signIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signInDemo: (memberId: string) => void;
  signOut: () => void;
  can: (perm: Permission) => boolean;
  theme: 'dark' | 'light';
  toggleTheme: () => void;

  addCustomer: (input: Partial<Customer> & { name: string; company: string }) => { ok: boolean; error?: string; id?: string };
  updateCustomer: (id: string, patch: Partial<Customer>) => void;
  deleteCustomer: (id: string) => { ok: boolean; error?: string };
  addNote: (customerId: string, body: string) => void;
  addInteraction: (customerId: string, type: Customer['interactions'][number]['type'], summary: string) => void;
  addAttachment: (customerId: string, file: { name: string; size: number; type: string; dataUrl?: string }) => { ok: boolean; error?: string };

  addDeal: (input: { title: string; customerId: string; ownerId: string; value: number; deadline: string; stage?: Stage; notes?: string }) => void;
  updateDeal: (id: string, patch: Partial<Deal>) => void;
  moveDeal: (id: string, stage: Stage, note?: string) => void;
  deleteDeal: (id: string) => { ok: boolean; error?: string };

  addInvoice: (input: Partial<Invoice> & { customerId: string; items: Invoice['items'] }) => Invoice | null;
  updateInvoice: (id: string, patch: Partial<Invoice>) => void;
  setInvoiceStatus: (id: string, status: Invoice['status']) => void;
  deleteInvoice: (id: string) => { ok: boolean; error?: string };

  addExpense: (input: Omit<Expense, 'id'>) => void;
  deleteExpense: (id: string) => void;

  addAppointment: (input: Omit<Appointment, 'id'>) => void;
  deleteAppointment: (id: string) => void;

  inviteMember: (input: { name: string; email: string; role: Role; title?: string }) => { ok: boolean; error?: string };
  updateMemberRole: (id: string, role: Role) => { ok: boolean; error?: string };
  removeMember: (id: string) => { ok: boolean; error?: string };

  addAutomation: (input: { name: string; trigger: Automation['trigger']; action: string }) => { ok: boolean; error?: string };
  toggleAutomation: (id: string) => void;
  deleteAutomation: (id: string) => void;

  logActivity: (kind: Activity['kind'], message: string) => void;

  recordAIUse: (tokens: number, task: string) => { ok: boolean; error?: string };
  addAIMessage: (msg: { role: 'user' | 'assistant'; content: string; task?: string; tokens?: number; error?: string }) => void;
  clearAI: () => void;

  changePlan: (plan: PlanId) => void;
  setPaymentMethod: (pm: { brand: string; last4: string; exp: string } | null) => void;
  updateSettings: (patch: Partial<Workspace['settings']>) => void;
  resetDemo: () => void;

  limits: { customers: number; seats: number; aiCredits: number; automations: number };
  usage: { customers: number; seats: number; aiCredits: number; automations: number };
};

const Ctx = createContext<Store | null>(null);

function loadWorkspace(): Workspace {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Workspace;
      if (parsed && parsed.version === 1 && Array.isArray(parsed.customers)) return parsed;
    }
  } catch {
    /* ignore corrupted state */
  }
  return createWorkspace();
}

function loadUser(data: Workspace): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as { id: string; email: string };
    const member = data.members.find((m) => m.id === saved.id || m.email === saved.email);
    if (!member) return null;
    return { id: member.id, name: member.name, email: member.email, role: member.role, color: member.color, title: member.title };
  } catch {
    return null;
  }
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<Workspace>(() => loadWorkspace());
  const [user, setUser] = useState<AuthUser | null>(() => loadUser(loadWorkspace()));
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(data));
    } catch {
      /* storage full — session still works in memory */
    }
  }, [data]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', data.settings.theme === 'dark');
  }, [data.settings.theme]);

  useEffect(() => {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify({ id: user.id, email: user.email }));
  }, [user]);

  const toast = useCallback((message: string, tone: Toast['tone'] = 'success') => {
    const id = uid('t');
    setToasts((prev) => [...prev, { id, message, tone }]);
    window.setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4200);
  }, []);

  const dismissToast = useCallback((id: string) => setToasts((prev) => prev.filter((t) => t.id !== id)), []);

  const logActivity = useCallback((kind: Activity['kind'], message: string) => {
    setData((d) => ({
      ...d,
      activities: [{ id: uid('ac'), actorId: user?.id ?? 'm1', kind, message, at: new Date().toISOString() }, ...d.activities].slice(0, 120),
    }));
  }, [user?.id]);

  const limits = useMemo(() => PLANS[data.subscription.plan].limits, [data.subscription.plan]);
  const usage = useMemo(
    () => ({
      customers: data.customers.length,
      seats: data.members.filter((m) => m.status !== 'invited').length + data.members.filter((m) => m.status === 'invited').length,
      aiCredits: data.aiUsage.creditsUsed,
      automations: data.automations.length,
    }),
    [data.customers.length, data.members, data.aiUsage.creditsUsed, data.automations.length],
  );

  const signIn = useCallback(async (email: string, password: string) => {
    const client = supabase();
    if (client) {
      const { data: auth, error } = await client.auth.signInWithPassword({ email, password });
      if (error || !auth.user) return { ok: false, error: error?.message ?? 'Could not sign in.' };
      const member = dataRef.current.members.find((m) => m.email.toLowerCase() === email.toLowerCase());
      const role: Role = (member?.role ?? (auth.user.user_metadata?.role as Role) ?? 'rep') as Role;
      setUser({
        id: auth.user.id,
        name: member?.name ?? (auth.user.user_metadata?.full_name as string) ?? email.split('@')[0],
        email,
        role,
        color: member?.color ?? '#2f6bff',
        title: member?.title ?? 'Team member',
      });
      return { ok: true };
    }
    const member = dataRef.current.members.find((m) => m.email.toLowerCase() === email.trim().toLowerCase());
    if (!member) return { ok: false, error: 'No teammate uses this email. Try a demo account below.' };
    if (password.length < 4) return { ok: false, error: 'Password must be at least 4 characters.' };
    if (member.status === 'invited') return { ok: false, error: 'This invite is still pending. Accept it from your email first.' };
    setUser({ id: member.id, name: member.name, email: member.email, role: member.role, color: member.color, title: member.title });
    return { ok: true };
  }, []);

  const signInDemo = useCallback((memberId: string) => {
    const member = dataRef.current.members.find((m) => m.id === memberId) ?? dataRef.current.members[0];
    setUser({ id: member.id, name: member.name, email: member.email, role: member.role, color: member.color, title: member.title });
  }, []);

  const signOut = useCallback(() => {
    supabase()?.auth.signOut().catch(() => undefined);
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  const value: Store = {
    data,
    user,
    toasts,
    toast,
    dismissToast,
    signIn,
    signInDemo,
    signOut,
    can: (perm) => can(user?.role, perm),
    theme: data.settings.theme,
    toggleTheme: () =>
      setData((d) => ({ ...d, settings: { ...d.settings, theme: d.settings.theme === 'dark' ? 'light' : 'dark' } })),

    addCustomer: (input) => {
      const limit = PLANS[dataRef.current.subscription.plan].limits.customers;
      if (dataRef.current.customers.length >= limit) {
        return { ok: false, error: `Your plan allows ${limit} customers. Upgrade to add more.` };
      }
      const id = uid('c');
      const now = new Date().toISOString();
      const customer: Customer = {
        id,
        name: input.name,
        company: input.company,
        email: input.email ?? '',
        phone: input.phone ?? '',
        status: input.status ?? 'lead',
        segment: input.segment ?? 'SMB',
        ownerId: input.ownerId ?? user?.id ?? 'm1',
        lifetimeValue: input.lifetimeValue ?? 0,
        createdAt: now,
        lastContactAt: now,
        website: input.website ?? '',
        location: input.location ?? '',
        tags: input.tags ?? ['New'],
        notes: [],
        attachments: [],
        interactions: [{ id: uid('i'), type: 'note', summary: 'Customer record created.', at: now, byId: user?.id ?? 'm1' }],
      };
      setData((d) => ({
        ...d,
        customers: [customer, ...d.customers],
        activities: [{ id: uid('ac'), actorId: user?.id ?? 'm1', kind: 'customer', message: `added a new lead: ${customer.name} (${customer.company})`, at: now }, ...d.activities],
      }));
      return { ok: true, id };
    },

    updateCustomer: (id, patch) =>
      setData((d) => ({ ...d, customers: d.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),

    deleteCustomer: (id) => {
      if (!can(user?.role, 'customers.delete')) return { ok: false, error: 'Your role cannot delete customers.' };
      const c = dataRef.current.customers.find((x) => x.id === id);
      setData((d) => ({
        ...d,
        customers: d.customers.filter((x) => x.id !== id),
        deals: d.deals.filter((x) => x.customerId !== id),
        invoices: d.invoices.filter((x) => x.customerId !== id),
        appointments: d.appointments.filter((x) => x.customerId !== id),
        activities: [{ id: uid('ac'), actorId: user?.id ?? 'm1', kind: 'customer', message: `deleted customer ${c?.name ?? id}`, at: new Date().toISOString() }, ...d.activities],
      }));
      return { ok: true };
    },

    addNote: (customerId, body) =>
      setData((d) => ({
        ...d,
        customers: d.customers.map((c) =>
          c.id === customerId
            ? { ...c, notes: [{ id: uid('n'), authorId: user?.id ?? 'm1', body, createdAt: new Date().toISOString() }, ...c.notes], lastContactAt: new Date().toISOString() }
            : c,
        ),
      })),

    addInteraction: (customerId, type, summary) =>
      setData((d) => ({
        ...d,
        customers: d.customers.map((c) =>
          c.id === customerId
            ? { ...c, lastContactAt: new Date().toISOString(), interactions: [{ id: uid('i'), type, summary, at: new Date().toISOString(), byId: user?.id ?? 'm1' }, ...c.interactions] }
            : c,
        ),
        activities: [{ id: uid('ac'), actorId: user?.id ?? 'm1', kind: 'customer', message: `logged a ${type} for ${d.customers.find((c) => c.id === customerId)?.name ?? 'a customer'}`, at: new Date().toISOString() }, ...d.activities],
      })),

    addAttachment: (customerId, file) => {
      const customer = dataRef.current.customers.find((c) => c.id === customerId);
      if (!customer) return { ok: false, error: 'Customer not found.' };
      if (file.size > 2_500_000) return { ok: false, error: 'Files must be 2.5 MB or smaller in this workspace.' };
      if (customer.attachments.length >= 8) return { ok: false, error: 'This customer already has 8 attachments.' };
      setData((d) => ({
        ...d,
        customers: d.customers.map((c) =>
          c.id === customerId
            ? { ...c, attachments: [...c.attachments, { id: uid('a'), name: file.name, size: file.size, type: file.type, createdAt: new Date().toISOString(), dataUrl: file.dataUrl }] }
            : c,
        ),
      }));
      return { ok: true };
    },

    addDeal: (input) => {
      const id = uid('d');
      const now = new Date().toISOString();
      const stage = input.stage ?? 'new';
      const deal: Deal = {
        id,
        title: input.title,
        customerId: input.customerId,
        ownerId: input.ownerId,
        value: input.value,
        stage,
        probability: stage === 'won' ? 100 : stage === 'lost' ? 0 : 30,
        deadline: input.deadline,
        createdAt: now,
        notes: input.notes ?? '',
        history: [{ id: uid('h'), at: now, byId: user?.id ?? 'm1', from: null, to: stage, note: 'Deal created' }],
      };
      setData((d) => ({
        ...d,
        deals: [deal, ...d.deals],
        activities: [{ id: uid('ac'), actorId: user?.id ?? 'm1', kind: 'deal', message: `created deal ${deal.title} ($${deal.value.toLocaleString('en-US')})`, at: now }, ...d.activities],
        automations: d.automations.map((a) =>
          a.enabled && a.trigger === 'lead-created' ? { ...a, runs: a.runs + 1, lastRunAt: now } : a,
        ),
      }));
    },

    updateDeal: (id, patch) =>
      setData((d) => ({ ...d, deals: d.deals.map((x) => (x.id === id ? { ...x, ...patch } : x)) })),

    moveDeal: (id, stage, note) => {
      const deal = dataRef.current.deals.find((x) => x.id === id);
      if (!deal || deal.stage === stage) return;
      const now = new Date().toISOString();
      setData((d) => ({
        ...d,
        deals: d.deals.map((x) =>
          x.id === id
            ? {
                ...x,
                stage,
                probability: stage === 'won' ? 100 : stage === 'lost' ? 0 : x.probability,
                history: [...x.history, { id: uid('h'), at: now, byId: user?.id ?? 'm1', from: x.stage, to: stage, note }],
              }
            : x,
        ),
        activities: [{ id: uid('ac'), actorId: user?.id ?? 'm1', kind: 'deal', message: `moved ${deal.title} to ${stage}`, at: now }, ...d.activities],
        automations: d.automations.map((a) =>
          a.enabled && a.trigger === 'deal-stage' ? { ...a, runs: a.runs + 1, lastRunAt: now } : a,
        ),
      }));
    },

    deleteDeal: (id) => {
      if (!can(user?.role, 'deals.edit')) return { ok: false, error: 'Your role cannot delete deals.' };
      setData((d) => ({ ...d, deals: d.deals.filter((x) => x.id !== id) }));
      return { ok: true };
    },

    addInvoice: (input) => {
      if (!can(user?.role, 'invoices.edit')) {
        toast('Your role cannot create invoices.', 'error');
        return null;
      }
      const now = new Date().toISOString();
      const inv: Invoice = {
        id: uid('inv'),
        number: input.number ?? nextInvoiceNumber(dataRef.current.invoices),
        customerId: input.customerId,
        issueDate: input.issueDate ?? now,
        dueDate: input.dueDate ?? new Date(Date.now() + 30 * 86400000).toISOString(),
        status: input.status ?? 'draft',
        items: input.items,
        taxRate: input.taxRate ?? 8,
        notes: input.notes ?? '',
      };
      setData((d) => ({
        ...d,
        invoices: [inv, ...d.invoices],
        activities: [{ id: uid('ac'), actorId: user?.id ?? 'm1', kind: 'invoice', message: `created invoice ${inv.number} for $${invoiceTotal(inv).toLocaleString('en-US')}`, at: now }, ...d.activities],
      }));
      return inv;
    },

    updateInvoice: (id, patch) =>
      setData((d) => ({ ...d, invoices: d.invoices.map((x) => (x.id === id ? { ...x, ...patch } : x)) })),

    setInvoiceStatus: (id, status) => {
      const now = new Date().toISOString();
      const inv = dataRef.current.invoices.find((x) => x.id === id);
      setData((d) => ({
        ...d,
        invoices: d.invoices.map((x) =>
          x.id === id ? { ...x, status, paidAt: status === 'paid' ? now : status === 'sent' ? undefined : x.paidAt } : x,
        ),
        activities: [{ id: uid('ac'), actorId: user?.id ?? 'm1', kind: 'invoice', message: `marked ${inv?.number ?? id} as ${status}`, at: now }, ...d.activities],
      }));
    },

    deleteInvoice: (id) => {
      if (!can(user?.role, 'invoices.edit')) return { ok: false, error: 'Your role cannot delete invoices.' };
      setData((d) => ({ ...d, invoices: d.invoices.filter((x) => x.id !== id) }));
      return { ok: true };
    },

    addExpense: (input) =>
      setData((d) => ({
        ...d,
        expenses: [{ ...input, id: uid('e') }, ...d.expenses],
        activities: [{ id: uid('ac'), actorId: user?.id ?? 'm1', kind: 'invoice', message: `recorded a $${input.amount.toLocaleString('en-US')} expense from ${input.vendor}`, at: new Date().toISOString() }, ...d.activities],
      })),

    deleteExpense: (id) => setData((d) => ({ ...d, expenses: d.expenses.filter((x) => x.id !== id) })),

    addAppointment: (input) =>
      setData((d) => ({ ...d, appointments: [...d.appointments, { ...input, id: uid('ap') }] })),

    deleteAppointment: (id) => setData((d) => ({ ...d, appointments: d.appointments.filter((x) => x.id !== id) })),

    inviteMember: ({ name, email, role, title }) => {
      if (!can(user?.role, 'team.manage')) return { ok: false, error: 'Only owners, admins and managers can invite teammates.' };
      if (dataRef.current.members.some((m) => m.email.toLowerCase() === email.toLowerCase().trim())) {
        return { ok: false, error: 'A teammate with this email already exists.' };
      }
      const seats = PLANS[dataRef.current.subscription.plan].limits.seats;
      if (dataRef.current.members.length >= seats) {
        return { ok: false, error: `Your plan includes ${seats} seats. Upgrade to invite more people.` };
      }
      const palette = ['#2f6bff', '#12b76a', '#a855f7', '#f59e0b', '#ec4899', '#22d3ee'];
      const member: Member = {
        id: uid('m'),
        name,
        email: email.trim(),
        role,
        title: title || 'Team member',
        status: 'invited',
        color: palette[dataRef.current.members.length % palette.length],
        invitedAt: new Date().toISOString(),
        joinedAt: new Date().toISOString(),
      };
      setData((d) => ({
        ...d,
        members: [...d.members, member],
        activities: [{ id: uid('ac'), actorId: user?.id ?? 'm1', kind: 'team', message: `invited ${name} as ${role}`, at: new Date().toISOString() }, ...d.activities],
      }));
      return { ok: true };
    },

    updateMemberRole: (id, role) => {
      if (!can(user?.role, 'team.manage')) return { ok: false, error: 'Your role cannot change permissions.' };
      if (dataRef.current.members.find((m) => m.id === id)?.role === 'owner') return { ok: false, error: 'The workspace owner keeps full access.' };
      setData((d) => ({ ...d, members: d.members.map((m) => (m.id === id ? { ...m, role } : m)) }));
      return { ok: true };
    },

    removeMember: (id) => {
      if (!can(user?.role, 'team.manage')) return { ok: false, error: 'Your role cannot remove teammates.' };
      if (dataRef.current.members.find((m) => m.id === id)?.role === 'owner') return { ok: false, error: 'The workspace owner cannot be removed.' };
      if (id === user?.id) return { ok: false, error: 'You cannot remove yourself.' };
      setData((d) => ({ ...d, members: d.members.filter((m) => m.id !== id) }));
      return { ok: true };
    },

    addAutomation: ({ name, trigger, action }) => {
      if (!can(user?.role, 'automations.manage')) return { ok: false, error: 'Your role cannot manage automations.' };
      const limit = PLANS[dataRef.current.subscription.plan].limits.automations;
      if (dataRef.current.automations.length >= limit) return { ok: false, error: `Your plan allows ${limit} automations.` };
      setData((d) => ({
        ...d,
        automations: [
          { id: uid('au'), name, trigger, action, enabled: true, runs: 0, lastRunAt: null, createdAt: new Date().toISOString() },
          ...d.automations,
        ],
      }));
      return { ok: true };
    },

    toggleAutomation: (id) =>
      setData((d) => ({ ...d, automations: d.automations.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)) })),

    deleteAutomation: (id) => setData((d) => ({ ...d, automations: d.automations.filter((a) => a.id !== id) })),

    logActivity,

    recordAIUse: (tokens, task) => {
      const usage = dataRef.current.aiUsage;
      const limit = PLANS[dataRef.current.subscription.plan].limits.aiCredits;
      if (usage.creditsUsed >= limit) {
        return { ok: false, error: `You have used all ${limit} Flow AI credits this month.` };
      }
      setData((d) => ({
        ...d,
        aiUsage: {
          ...d.aiUsage,
          creditLimit: limit,
          creditsUsed: Math.min(limit, d.aiUsage.creditsUsed + 1),
          runs: [{ id: uid('r'), task, at: new Date().toISOString(), tokens }, ...d.aiUsage.runs].slice(0, 40),
        },
      }));
      return { ok: true };
    },

    addAIMessage: (msg) =>
      setData((d) => ({
        ...d,
        aiMessages: [...d.aiMessages, { ...msg, id: uid('am'), at: new Date().toISOString() }].slice(-40),
      })),

    clearAI: () => setData((d) => ({ ...d, aiMessages: [] })),

    changePlan: (plan) => {
      if (!can(user?.role, 'billing.manage')) {
        toast('Only owners and admins can change the plan.', 'error');
        return;
      }
      setData((d) => ({
        ...d,
        subscription: {
          ...d.subscription,
          plan,
          status: 'active',
          billing: [
            { id: uid('b'), date: new Date().toISOString(), amount: PLANS[plan].price, plan, status: 'paid', invoiceNo: `SUB-2026-${String(12 + d.subscription.billing.length).padStart(4, '0')}`, method: d.subscription.paymentMethod ? `${d.subscription.paymentMethod.brand} •••• ${d.subscription.paymentMethod.last4}` : 'Card' },
            ...d.subscription.billing,
          ],
        },
        aiUsage: { ...d.aiUsage, creditLimit: PLANS[plan].limits.aiCredits },
        activities: [{ id: uid('ac'), actorId: user?.id ?? 'm1', kind: 'auth', message: `switched the workspace to the ${PLANS[plan].name} plan`, at: new Date().toISOString() }, ...d.activities],
      }));
    },

    setPaymentMethod: (pm) => setData((d) => ({ ...d, subscription: { ...d.subscription, paymentMethod: pm } })),

    updateSettings: (patch) => setData((d) => ({ ...d, settings: { ...d.settings, ...patch } })),

    resetDemo: () => {
      const fresh = createWorkspace();
      setData(fresh);
      toast('Demo workspace restored with fresh data.', 'info');
    },
    limits,
    usage,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useStore must be used inside WorkspaceProvider');
  return ctx;
}

export const useMember = (id: string | undefined) => {
  const { data } = useStore();
  return data.members.find((m) => m.id === id);
};

export const demoAccounts = [
  { id: 'm1', role: 'Owner' },
  { id: 'm2', role: 'Manager' },
  { id: 'm3', role: 'Sales rep' },
];

export { daysAgo };
