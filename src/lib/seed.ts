import type {
  Activity, Appointment, Automation, Customer, Deal, Expense, Invoice, Member, Stage, Workspace,
} from './types';
import { addDays, daysAgo, inDays, uid } from './utils';

const member = (
  id: string, name: string, email: string, role: Member['role'], title: string, color: string,
  status: Member['status'] = 'active', invitedAt?: string,
): Member => ({
  id, name, email, role, title, color, status,
  joinedAt: daysAgo(210),
  invitedAt,
});

export const members: Member[] = [
  member('m1', 'Ava Bennett', 'ava@flowcrm.io', 'owner', 'Founder & CEO', '#2f6bff'),
  member('m2', 'Daniel Osei', 'daniel@flowcrm.io', 'manager', 'Head of Sales', '#12b76a'),
  member('m3', 'Priya Raman', 'priya@flowcrm.io', 'rep', 'Account Executive', '#a855f7'),
  member('m4', 'Marcus Lee', 'marcus@flowcrm.io', 'admin', 'Revenue Operations', '#f59e0b'),
  member('m5', 'Sofia Alvarez', 'sofia@flowcrm.io', 'rep', 'Account Executive', '#ec4899', 'invited', daysAgo(2)),
];

type Seed = {
  id: string; name: string; company: string; email: string; phone: string;
  status: Customer['status']; segment: Customer['segment']; ownerId: string;
  ltv: number; created: number; lastContact: number; website: string; location: string;
  tags: string[]; notes: [string, string, number][]; interactions: [Customer['interactions'][number]['type'], string, number, string][];
};

const seeds: Seed[] = [
  {
    id: 'c1', name: 'Olivia Grant', company: 'Northwind Analytics', email: 'olivia@northwind.io', phone: '+1 (415) 555-0188',
    status: 'customer', segment: 'Enterprise', ownerId: 'm2', ltv: 148000, created: 240, lastContact: 1,
    website: 'northwind.io', location: 'San Francisco, CA', tags: ['Enterprise', 'Expansion'],
    notes: [['Renewal champion inside the data team. Wants SSO before Q1.', 'm2', 4], ['Budget approved for 40 more seats in January.', 'm1', 12]],
    interactions: [['call', 'Quarterly business review — expansion to 120 seats discussed.', 1, 'm2'], ['email', 'Sent the SSO rollout plan and pricing addendum.', 5, 'm2'], ['meeting', 'Onsite workshop with the analytics leadership team.', 18, 'm1']],
  },
  {
    id: 'c2', name: 'Ethan Cole', company: 'Vertex Labs', email: 'ethan@vertexlabs.com', phone: '+1 (646) 555-0121',
    status: 'customer', segment: 'Startup', ownerId: 'm3', ltv: 36500, created: 130, lastContact: 2,
    website: 'vertexlabs.com', location: 'New York, NY', tags: ['Fast growth', 'Referral'],
    notes: [['Referred two other startups. Keep the champion warm.', 'm3', 9]],
    interactions: [['email', 'Follow-up on the API usage report.', 2, 'm3'], ['call', 'Walked through the new automation builder.', 14, 'm3']],
  },
  {
    id: 'c3', name: 'Hannah Park', company: 'Brightline Studio', email: 'hannah@brightline.studio', phone: '+1 (312) 555-0147',
    status: 'customer', segment: 'Agency', ownerId: 'm2', ltv: 52400, created: 190, lastContact: 6,
    website: 'brightline.studio', location: 'Chicago, IL', tags: ['Agency', 'Multi-client'],
    notes: [['Needs per-client reporting. Product gave a workaround.', 'm2', 21]],
    interactions: [['meeting', 'Reviewed Q3 reporting needs with the ops team.', 6, 'm2'], ['email', 'Shared invoice #INV-2026-0004.', 20, 'm4']],
  },
  {
    id: 'c4', name: 'Lucas Meyer', company: 'Kestrel Logistics', email: 'lucas@kestrel.co', phone: '+49 30 555 0173',
    status: 'customer', segment: 'Enterprise', ownerId: 'm2', ltv: 96000, created: 300, lastContact: 11,
    website: 'kestrel.co', location: 'Berlin, Germany', tags: ['Enterprise', 'At risk'],
    notes: [['Usage dipped 18% month over month. Schedule a health check.', 'm1', 3]],
    interactions: [['email', 'Sent the usage dip analysis.', 11, 'm2'], ['call', 'Support escalation on the CSV import.', 27, 'm4']],
  },
  {
    id: 'c5', name: 'Mia Robinson', company: 'Solstice Health', email: 'mia@solsticehealth.com', phone: '+1 (617) 555-0192',
    status: 'lead', segment: 'Enterprise', ownerId: 'm3', ltv: 0, created: 6, lastContact: 1,
    website: 'solsticehealth.com', location: 'Boston, MA', tags: ['Inbound', 'Healthcare'],
    notes: [['Inbound from the pricing page. 80 reps, HIPAA review in progress.', 'm3', 1]],
    interactions: [['email', 'Answered the security questionnaire.', 1, 'm3'], ['call', 'Discovery call — 35 minutes, strong fit.', 3, 'm3']],
  },
  {
    id: 'c6', name: 'Noah Whitaker', company: 'Cobalt Robotics', email: 'noah@cobaltrobotics.io', phone: '+1 (206) 555-0110',
    status: 'lead', segment: 'Startup', ownerId: 'm3', ltv: 0, created: 13, lastContact: 4,
    website: 'cobaltrobotics.io', location: 'Seattle, WA', tags: ['Product-led', 'Trial'],
    notes: [['Trial started with 6 seats. Wants to see automation limits.', 'm3', 4]],
    interactions: [['email', 'Sent trial onboarding checklist.', 4, 'm3'], ['call', 'Trial kickoff call with the RevOps lead.', 12, 'm3']],
  },
  {
    id: 'c7', name: 'Isabella Rossi', company: 'Lumen Foods', email: 'isabella@lumenfoods.com', phone: '+39 02 555 0164',
    status: 'lead', segment: 'SMB', ownerId: 'm2', ltv: 0, created: 3, lastContact: 0,
    website: 'lumenfoods.com', location: 'Milan, Italy', tags: ['Event lead', 'Retail'],
    notes: [['Met at SaaS Italia. Needs invoicing in EUR.', 'm2', 0]],
    interactions: [['note', 'Scanned badge at SaaS Italia booth.', 3, 'm2']],
  },
  {
    id: 'c8', name: 'James Okafor', company: 'Helix Financial', email: 'james@helixfin.com', phone: '+1 (212) 555-0139',
    status: 'customer', segment: 'Enterprise', ownerId: 'm2', ltv: 212000, created: 420, lastContact: 8,
    website: 'helixfin.com', location: 'New York, NY', tags: ['Enterprise', 'Strategic'],
    notes: [['Board-level sponsor. Quarterly exec review booked.', 'm1', 8]],
    interactions: [['meeting', 'Exec review — renewal signed for 24 months.', 8, 'm1'], ['email', 'Sent the signed order form.', 30, 'm4']],
  },
  {
    id: 'c9', name: 'Amara Diallo', company: 'Tessera Design', email: 'amara@tessera.design', phone: '+1 (305) 555-0155',
    status: 'lead', segment: 'Agency', ownerId: 'm3', ltv: 0, created: 21, lastContact: 9,
    website: 'tessera.design', location: 'Miami, FL', tags: ['Agency', 'Nurture'],
    notes: [['Waiting on their client retainer renewal before deciding.', 'm3', 9]],
    interactions: [['email', 'Sent a comparison against their spreadsheet process.', 9, 'm3']],
  },
  {
    id: 'c10', name: 'Benjamin Frost', company: 'Arcadia Energy', email: 'ben@arcadiaenergy.com', phone: '+44 20 555 0177',
    status: 'lead', segment: 'Enterprise', ownerId: 'm2', ltv: 0, created: 34, lastContact: 15,
    website: 'arcadiaenergy.com', location: 'London, UK', tags: ['Enterprise', 'Procurement'],
    notes: [['Procurement asked for SOC 2 report twice. Legal is slow.', 'm2', 15]],
    interactions: [['email', 'Sent SOC 2 Type II summary.', 15, 'm2'], ['call', 'Security review with their CISO.', 22, 'm4']],
  },
  {
    id: 'c11', name: 'Chloe Nguyen', company: 'Maple & Co', email: 'chloe@mapleco.ca', phone: '+1 (416) 555-0113',
    status: 'customer', segment: 'SMB', ownerId: 'm3', ltv: 18400, created: 95, lastContact: 17,
    website: 'mapleco.ca', location: 'Toronto, Canada', tags: ['SMB', 'Referral'],
    notes: [['Happy but quiet. Ask for a testimonial.', 'm3', 17]],
    interactions: [['email', 'Check-in email, no reply yet.', 17, 'm3']],
  },
  {
    id: 'c12', name: 'Ryan Patel', company: 'Quanta Systems', email: 'ryan@quantasys.dev', phone: '+1 (408) 555-0198',
    status: 'lead', segment: 'Startup', ownerId: 'm3', ltv: 0, created: 1, lastContact: 1,
    website: 'quantasys.dev', location: 'San Jose, CA', tags: ['Inbound', 'High intent'],
    notes: [['Requested a demo for next week. 20 seats budgeted.', 'm3', 1]],
    interactions: [['note', 'Demo request from website form.', 1, 'm3']],
  },
  {
    id: 'c13', name: 'Gregory Shaw', company: 'Ironbridge Legal', email: 'gshaw@ironbridge.legal', phone: '+1 (215) 555-0146',
    status: 'churned', segment: 'SMB', ownerId: 'm2', ltv: 9200, created: 500, lastContact: 120,
    website: 'ironbridge.legal', location: 'Philadelphia, PA', tags: ['Churned', 'Win-back'],
    notes: [['Left for a cheaper tool. Revisit after the Q1 pricing update.', 'm2', 120]],
    interactions: [['email', 'Cancellation confirmation.', 120, 'm4']],
  },
  {
    id: 'c14', name: 'Elena Petrova', company: 'Nimbus Cloud', email: 'elena@nimbuscloud.io', phone: '+1 (650) 555-0134',
    status: 'customer', segment: 'Startup', ownerId: 'm3', ltv: 41200, created: 160, lastContact: 5,
    website: 'nimbuscloud.io', location: 'Palo Alto, CA', tags: ['Fast growth', 'Expansion'],
    notes: [['Asked about annual billing discount.', 'm3', 5]],
    interactions: [['call', 'Discussed annual plan and 2-month discount.', 5, 'm3'], ['email', 'Sent annual pricing sheet.', 7, 'm3']],
  },
  {
    id: 'c15', name: 'Tomas Bauer', company: 'Solaris Retail', email: 'tomas@solarisretail.de', phone: '+49 89 555 0128',
    status: 'lead', segment: 'SMB', ownerId: 'm2', ltv: 0, created: 45, lastContact: 40,
    website: 'solarisretail.de', location: 'Munich, Germany', tags: ['Nurture', 'Stale'],
    notes: [['No reply in over a month. Try a new angle with the ops manager.', 'm2', 40]],
    interactions: [['email', 'Second follow-up sent, no response.', 40, 'm2']],
  },
  {
    id: 'c16', name: 'Aisha Bello', company: 'Ridgeway Media', email: 'aisha@ridgeway.media', phone: '+1 (404) 555-0161',
    status: 'customer', segment: 'Agency', ownerId: 'm3', ltv: 63800, created: 275, lastContact: 3,
    website: 'ridgeway.media', location: 'Atlanta, GA', tags: ['Agency', 'Advocate'],
    notes: [['Will speak at the customer webinar in February.', 'm1', 3]],
    interactions: [['meeting', 'Webinar planning session.', 3, 'm1'], ['email', 'Sent the speaker brief.', 9, 'm1']],
  },
];

export const customers: Customer[] = seeds.map((s) => ({
  id: s.id,
  name: s.name,
  company: s.company,
  email: s.email,
  phone: s.phone,
  status: s.status,
  segment: s.segment,
  ownerId: s.ownerId,
  lifetimeValue: s.ltv,
  createdAt: daysAgo(s.created),
  lastContactAt: daysAgo(s.lastContact),
  website: s.website,
  location: s.location,
  tags: s.tags,
  notes: s.notes.map(([body, authorId, ago], i) => ({
    id: `n_${s.id}_${i}`,
    authorId,
    body,
    createdAt: daysAgo(ago),
  })),
  attachments: s.id === 'c1'
    ? [{ id: 'a_c1_1', name: 'Northwind-MSA-2026.pdf', size: 482113, type: 'application/pdf', createdAt: daysAgo(30) }]
    : s.id === 'c8'
      ? [{ id: 'a_c8_1', name: 'Helix-order-form-signed.pdf', size: 268400, type: 'application/pdf', createdAt: daysAgo(8) }]
      : [],
  interactions: s.interactions.map(([type, summary, ago, byId], i) => ({
    id: `i_${s.id}_${i}`,
    type,
    summary,
    at: daysAgo(ago),
    byId,
  })),
}));

const deal = (
  id: string, title: string, customerId: string, ownerId: string, value: number,
  stage: Stage, probability: number, deadlineDays: number, createdAgo: number, notes: string,
): Deal => ({
  id, title, customerId, ownerId, value, stage, probability,
  deadline: addDays(new Date().toISOString(), deadlineDays),
  createdAt: daysAgo(createdAgo),
  notes,
  history: [
    { id: uid('h'), at: daysAgo(createdAgo), byId: ownerId, from: null, to: 'new', note: 'Deal created' },
    ...(stage !== 'new'
      ? [{ id: uid('h'), at: daysAgo(Math.max(1, Math.round(createdAgo * 0.6))), byId: ownerId, from: 'new' as Stage, to: (stage === 'won' || stage === 'lost' ? 'negotiation' : stage === 'negotiation' ? 'proposal' : stage) as Stage }]
      : []),
    ...(stage === 'won' || stage === 'lost'
      ? [{ id: uid('h'), at: daysAgo(Math.max(1, Math.round(createdAgo * 0.2))), byId: ownerId, from: 'negotiation' as Stage, to: stage }]
      : []),
  ],
  lostReason: stage === 'lost' ? 'Lost to a cheaper competitor on price.' : undefined,
});

export const deals: Deal[] = [
  deal('d1', 'Northwind — 40 seat expansion', 'c1', 'm2', 48000, 'negotiation', 75, 12, 26, 'Security review passed. Waiting on procurement signature.'),
  deal('d2', 'Solstice Health — Enterprise rollout', 'c5', 'm3', 96000, 'qualified', 45, 34, 18, 'HIPAA review in progress with their legal team.'),
  deal('d3', 'Cobalt Robotics — Team plan', 'c6', 'm3', 14400, 'proposal', 55, 9, 14, 'Proposal sent with 15% annual discount.'),
  deal('d4', 'Helix Financial — 24 month renewal', 'c8', 'm2', 212000, 'won', 100, -6, 48, 'Signed. Implementation kickoff booked.'),
  deal('d5', 'Lumen Foods — Starter to Pro upgrade', 'c7', 'm2', 7200, 'contacted', 25, 21, 5, 'Needs EUR invoicing support. Confirmed with product.'),
  deal('d6', 'Arcadia Energy — SOC 2 procurement', 'c10', 'm2', 84000, 'proposal', 40, 45, 32, 'Procurement timeline slipped. Keep legal engaged.'),
  deal('d7', 'Quanta Systems — 20 seats', 'c12', 'm3', 9600, 'new', 15, 27, 1, 'Inbound demo request. High intent.'),
  deal('d8', 'Tessera Design — Agency plan', 'c9', 'm3', 11800, 'contacted', 30, 18, 20, 'Waiting on their retainer renewal.'),
  deal('d9', 'Nimbus Cloud — annual upgrade', 'c14', 'm3', 24000, 'negotiation', 70, 7, 22, 'Annual discount agreed, generating contract.'),
  deal('d10', 'Brightline — Q1 upsell', 'c3', 'm2', 15800, 'qualified', 50, 40, 12, 'Per-client reporting is the blocker.'),
  deal('d11', 'Kestrel — win-back package', 'c4', 'm2', 32000, 'new', 20, 50, 6, 'Usage dip needs a health plan first.'),
  deal('d12', 'Solaris Retail — Starter plan', 'c15', 'm2', 5800, 'lost', 0, -3, 44, 'No response after three follow-ups.'),
  deal('d13', 'Ridgeway Media — seats expansion', 'c16', 'm3', 18400, 'won', 100, -2, 30, 'Expanded from 12 to 20 seats.'),
  deal('d14', 'Maple & Co — annual renewal', 'c11', 'm3', 6400, 'proposal', 60, 25, 16, 'Renewal proposal sent last week.'),
];

const invoice = (
  id: string, number: string, customerId: string, issueAgo: number, dueIn: number,
  status: Invoice['status'], items: [string, number, number][], paidAgo?: number,
): Invoice => ({
  id, number, customerId,
  issueDate: daysAgo(issueAgo),
  dueDate: addDays(daysAgo(issueAgo), dueIn),
  status,
  items: items.map(([description, qty, rate], i) => ({ id: `it_${id}_${i}`, description, qty, rate })),
  taxRate: 8,
  notes: 'Payment due within 30 days. Bank transfer preferred.',
  paidAt: paidAgo !== undefined ? daysAgo(paidAgo) : undefined,
});

export const invoices: Invoice[] = [
  invoice('inv1', 'INV-2026-0001', 'c8', 28, 30, 'paid', [['Enterprise annual contract — 80 seats', 1, 48000], ['Onboarding and migration', 1, 6500]], 20),
  invoice('inv2', 'INV-2026-0002', 'c1', 22, 30, 'paid', [['Professional plan — 80 seats / year', 1, 38400], ['Revenue analytics add-on', 1, 4800]], 10),
  invoice('inv3', 'INV-2026-0003', 'c16', 16, 30, 'paid', [['Agency plan — 20 seats / month', 12, 1590]], 4),
  invoice('inv4', 'INV-2026-0004', 'c3', 14, 30, 'overdue', [['Business plan — 15 seats / quarter', 1, 8925], ['Custom reporting setup', 1, 1200]]),
  invoice('inv5', 'INV-2026-0005', 'c4', 9, 30, 'sent', [['Enterprise platform fee', 1, 24000], ['Priority support', 1, 3600]]),
  invoice('inv6', 'INV-2026-0006', 'c14', 6, 30, 'sent', [['Professional plan — 30 seats / quarter', 1, 5400]]),
  invoice('inv7', 'INV-2026-0007', 'c2', 3, 30, 'sent', [['Startup plan — 12 seats / month', 1, 948]]),
  invoice('inv8', 'INV-2026-0008', 'c11', 2, 30, 'draft', [['SMB plan — 8 seats / year', 1, 6384]]),
  invoice('inv9', 'INV-2026-0009', 'c15', 40, 30, 'overdue', [['Starter plan — 5 seats / quarter', 1, 435]]),
];

export const expenses: Expense[] = [
  { id: 'e1', vendor: 'Vercel', category: 'Software', amount: 240, date: daysAgo(3), note: 'Hosting — production' },
  { id: 'e2', vendor: 'Supabase', category: 'Software', amount: 380, date: daysAgo(3), note: 'Database + storage' },
  { id: 'e3', vendor: 'Google Ads', category: 'Marketing', amount: 4200, date: daysAgo(8), note: 'Q4 demand gen' },
  { id: 'e4', vendor: 'LinkedIn', category: 'Marketing', amount: 1850, date: daysAgo(11), note: 'Sponsored content' },
  { id: 'e5', vendor: 'Delta Air Lines', category: 'Travel', amount: 940, date: daysAgo(14), note: 'Enterprise onsites' },
  { id: 'e6', vendor: 'WeWork', category: 'Office', amount: 2100, date: daysAgo(16), note: 'Team office — December' },
  { id: 'e7', vendor: 'Notion', category: 'Software', amount: 96, date: daysAgo(19), note: 'Team workspace' },
  { id: 'e8', vendor: 'SaaS Italia', category: 'Marketing', amount: 3200, date: daysAgo(24), note: 'Conference booth' },
  { id: 'e9', vendor: 'Gusto', category: 'Payroll', amount: 24800, date: daysAgo(5), note: 'November payroll' },
  { id: 'e10', vendor: 'Figma', category: 'Software', amount: 180, date: daysAgo(26), note: 'Design seats' },
];

export const appointments: Appointment[] = [
  { id: 'ap1', title: 'Northwind — renewal negotiation', customerId: 'c1', ownerId: 'm2', start: inDays(0, 15), durationMin: 45, kind: 'review', location: 'Google Meet' },
  { id: 'ap2', title: 'Quanta Systems — product demo', customerId: 'c12', ownerId: 'm3', start: inDays(1, 11), durationMin: 30, kind: 'demo', location: 'Zoom' },
  { id: 'ap3', title: 'Solstice Health — security review', customerId: 'c5', ownerId: 'm4', start: inDays(2, 14), durationMin: 60, kind: 'call', location: 'Teams' },
  { id: 'ap4', title: 'Nimbus Cloud — contract review', customerId: 'c14', ownerId: 'm3', start: inDays(3, 9), durationMin: 30, kind: 'review', location: 'Phone' },
  { id: 'ap5', title: 'Cobalt Robotics — trial check-in', customerId: 'c6', ownerId: 'm3', start: inDays(4, 16), durationMin: 30, kind: 'call', location: 'Zoom' },
  { id: 'ap6', title: 'Ridgeway Media — webinar walkthrough', customerId: 'c16', ownerId: 'm1', start: inDays(6, 13), durationMin: 45, kind: 'onboarding', location: 'Google Meet' },
];

export const activities: Activity[] = [
  { id: uid('ac'), actorId: 'm2', kind: 'deal', message: 'moved Northwind — 40 seat expansion to Negotiation', at: daysAgo(0) },
  { id: uid('ac'), actorId: 'm3', kind: 'customer', message: 'added a new lead: Ryan Patel (Quanta Systems)', at: daysAgo(1) },
  { id: uid('ac'), actorId: 'm4', kind: 'invoice', message: 'marked INV-2026-0003 as paid', at: daysAgo(1) },
  { id: uid('ac'), actorId: 'm1', kind: 'ai', message: 'generated a performance summary with Flow AI', at: daysAgo(2) },
  { id: uid('ac'), actorId: 'm3', kind: 'deal', message: 'won Ridgeway Media — seats expansion ($18,400)', at: daysAgo(2) },
  { id: uid('ac'), actorId: 'm4', kind: 'team', message: 'invited Sofia Alvarez as Sales rep', at: daysAgo(2) },
  { id: uid('ac'), actorId: 'm2', kind: 'customer', message: 'logged a call with Olivia Grant (Northwind Analytics)', at: daysAgo(1) },
  { id: uid('ac'), actorId: 'm1', kind: 'invoice', message: 'created invoice INV-2026-0006 for Nimbus Cloud', at: daysAgo(6) },
  { id: uid('ac'), actorId: 'm4', kind: 'automation', message: "'Invoice overdue reminder' ran for 2 invoices", at: daysAgo(4) },
  { id: uid('ac'), actorId: 'm2', kind: 'customer', message: 'moved Amelia? no — updated Lumen Foods segment to SMB', at: daysAgo(3) },
  { id: uid('ac'), actorId: 'm3', kind: 'deal', message: 'created deal Nimbus Cloud — annual upgrade ($24,000)', at: daysAgo(22) },
  { id: uid('ac'), actorId: 'm4', kind: 'invoice', message: 'sent payment reminder for INV-2026-0004', at: daysAgo(5) },
  { id: uid('ac'), actorId: 'm1', kind: 'auth', message: 'enabled two-factor authentication for the workspace', at: daysAgo(9) },
  { id: uid('ac'), actorId: 'm2', kind: 'automation', message: "'New lead notification' ran for Solstice Health", at: daysAgo(6) },
  { id: uid('ac'), actorId: 'm3', kind: 'customer', message: 'attached a document to Vertex Labs', at: daysAgo(9) },
  { id: uid('ac'), actorId: 'm2', kind: 'deal', message: 'marked Solaris Retail — Starter plan as lost', at: daysAgo(3) },
];

export const automations: Automation[] = [
  { id: 'au1', name: 'New lead notification', trigger: 'lead-created', action: 'Notify the assigned owner by email and in-app, then create a call task for today.', enabled: true, runs: 142, lastRunAt: daysAgo(1), createdAt: daysAgo(200) },
  { id: 'au2', name: 'Stale follow-up nudge', trigger: 'followup-stale', action: 'Create a follow-up task for the deal owner after 7 days without contact.', enabled: true, runs: 68, lastRunAt: daysAgo(2), createdAt: daysAgo(160) },
  { id: 'au3', name: 'Deal won celebration', trigger: 'deal-stage', action: 'Post to the #wins channel and notify every admin when a deal reaches Won.', enabled: true, runs: 31, lastRunAt: daysAgo(2), createdAt: daysAgo(120) },
  { id: 'au4', name: 'Invoice overdue reminder', trigger: 'invoice-overdue', action: 'Email the customer a payment reminder and flag the invoice for the finance owner.', enabled: true, runs: 24, lastRunAt: daysAgo(4), createdAt: daysAgo(90) },
  { id: 'au5', name: 'Appointment reminder', trigger: 'appointment-soon', action: 'Send the customer and rep a reminder 24 hours before the meeting.', enabled: false, runs: 12, lastRunAt: daysAgo(18), createdAt: daysAgo(60) },
];

export const monthlySeries = [
  { month: 'May', revenue: 41200, expenses: 23800, leads: 42, deals: 9 },
  { month: 'Jun', revenue: 46800, expenses: 25100, leads: 51, deals: 12 },
  { month: 'Jul', revenue: 52400, expenses: 27400, leads: 47, deals: 11 },
  { month: 'Aug', revenue: 49600, expenses: 26900, leads: 58, deals: 14 },
  { month: 'Sep', revenue: 61300, expenses: 30200, leads: 66, deals: 17 },
  { month: 'Oct', revenue: 68900, expenses: 31800, leads: 74, deals: 19 },
  { month: 'Nov', revenue: 74200, expenses: 33400, leads: 81, deals: 22 },
  { month: 'Dec', revenue: 81600, expenses: 34600, leads: 63, deals: 16 },
];

export function createWorkspace(): Workspace {
  return {
    version: 1,
    members,
    customers,
    deals,
    invoices,
    expenses,
    appointments,
    activities,
    automations,
    subscription: {
      plan: 'professional',
      status: 'active',
      seats: 5,
      renewsAt: inDays(18, 9),
      startedAt: daysAgo(184),
      billing: [
        { id: 'b1', date: daysAgo(18), amount: 79, plan: 'professional', status: 'paid', invoiceNo: 'SUB-2026-0011', method: 'Visa •••• 4242' },
        { id: 'b2', date: daysAgo(48), amount: 79, plan: 'professional', status: 'paid', invoiceNo: 'SUB-2026-0010', method: 'Visa •••• 4242' },
        { id: 'b3', date: daysAgo(78), amount: 79, plan: 'professional', status: 'paid', invoiceNo: 'SUB-2026-0009', method: 'Visa •••• 4242' },
        { id: 'b4', date: daysAgo(108), amount: 79, plan: 'professional', status: 'paid', invoiceNo: 'SUB-2026-0008', method: 'Visa •••• 4242' },
        { id: 'b5', date: daysAgo(138), amount: 29, plan: 'starter', status: 'paid', invoiceNo: 'SUB-2026-0007', method: 'Visa •••• 4242' },
      ],
      paymentMethod: { brand: 'Visa', last4: '4242', exp: '08 / 2028' },
    },
    aiUsage: {
      creditsUsed: 126,
      creditLimit: 500,
      month: new Date().toISOString().slice(0, 7),
      runs: [
        { id: 'r1', task: 'Follow-up email', at: daysAgo(0), tokens: 412 },
        { id: 'r2', task: 'Deal next actions', at: daysAgo(1), tokens: 688 },
        { id: 'r3', task: 'Performance summary', at: daysAgo(2), tokens: 1204 },
        { id: 'r4', task: 'Customer summary', at: daysAgo(2), tokens: 534 },
        { id: 'r5', task: 'Proposal draft', at: daysAgo(4), tokens: 986 },
      ],
    },
    aiMessages: [],
    settings: { company: 'FlowCRM Inc.', currency: 'USD', theme: 'dark', timezone: 'America/Los_Angeles' },
  };
}
