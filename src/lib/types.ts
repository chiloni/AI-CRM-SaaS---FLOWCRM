export type Role = 'owner' | 'admin' | 'manager' | 'rep';

export type Member = {
  id: string;
  name: string;
  email: string;
  role: Role;
  title: string;
  status: 'active' | 'invited';
  color: string;
  invitedAt?: string;
  joinedAt: string;
};

export type Note = {
  id: string;
  authorId: string;
  body: string;
  createdAt: string;
};

export type Attachment = {
  id: string;
  name: string;
  size: number;
  type: string;
  createdAt: string;
  dataUrl?: string;
};

export type Interaction = {
  id: string;
  type: 'call' | 'email' | 'meeting' | 'note' | 'task';
  summary: string;
  at: string;
  byId: string;
};

export type Customer = {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  status: 'lead' | 'customer' | 'churned';
  segment: 'Enterprise' | 'SMB' | 'Startup' | 'Agency';
  ownerId: string;
  lifetimeValue: number;
  createdAt: string;
  lastContactAt: string;
  website: string;
  location: string;
  tags: string[];
  notes: Note[];
  attachments: Attachment[];
  interactions: Interaction[];
};

export type Stage = 'new' | 'contacted' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost';

export type DealHistory = {
  id: string;
  at: string;
  byId: string;
  from: Stage | null;
  to: Stage;
  note?: string;
};

export type Deal = {
  id: string;
  title: string;
  customerId: string;
  ownerId: string;
  value: number;
  stage: Stage;
  probability: number;
  deadline: string;
  createdAt: string;
  history: DealHistory[];
  notes: string;
  lostReason?: string;
};

export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue';

export type InvoiceItem = { id: string; description: string; qty: number; rate: number };

export type Invoice = {
  id: string;
  number: string;
  customerId: string;
  issueDate: string;
  dueDate: string;
  status: InvoiceStatus;
  items: InvoiceItem[];
  taxRate: number;
  notes: string;
  paidAt?: string;
};

export type Expense = {
  id: string;
  vendor: string;
  category: 'Software' | 'Marketing' | 'Travel' | 'Office' | 'Payroll' | 'Other';
  amount: number;
  date: string;
  note: string;
};

export type Appointment = {
  id: string;
  title: string;
  customerId: string;
  ownerId: string;
  start: string;
  durationMin: number;
  kind: 'demo' | 'call' | 'review' | 'onboarding';
  location: string;
};

export type Activity = {
  id: string;
  actorId: string;
  kind: 'customer' | 'deal' | 'invoice' | 'team' | 'ai' | 'automation' | 'auth';
  message: string;
  at: string;
};

export type AutomationTrigger =
  | 'lead-created'
  | 'deal-stage'
  | 'invoice-overdue'
  | 'appointment-soon'
  | 'followup-stale';

export type Automation = {
  id: string;
  name: string;
  trigger: AutomationTrigger;
  action: string;
  enabled: boolean;
  runs: number;
  lastRunAt: string | null;
  createdAt: string;
};

export type PlanId = 'starter' | 'professional' | 'business';

export type BillingRecord = {
  id: string;
  date: string;
  amount: number;
  plan: PlanId;
  status: 'paid' | 'pending' | 'failed';
  invoiceNo: string;
  method: string;
};

export type Subscription = {
  plan: PlanId;
  status: 'trialing' | 'active' | 'past_due' | 'canceled';
  seats: number;
  renewsAt: string;
  startedAt: string;
  trialEndsAt?: string;
  billing: BillingRecord[];
  paymentMethod: { brand: string; last4: string; exp: string } | null;
};

export type AIUsage = {
  creditsUsed: number;
  creditLimit: number;
  month: string;
  runs: { id: string; task: string; at: string; tokens: number }[];
};

export type AIMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  at: string;
  task?: string;
  tokens?: number;
  error?: string;
};

export type Workspace = {
  version: number;
  members: Member[];
  customers: Customer[];
  deals: Deal[];
  invoices: Invoice[];
  expenses: Expense[];
  appointments: Appointment[];
  activities: Activity[];
  automations: Automation[];
  subscription: Subscription;
  aiUsage: AIUsage;
  aiMessages: AIMessage[];
  settings: {
    company: string;
    currency: string;
    theme: 'dark' | 'light';
    timezone: string;
  };
};
