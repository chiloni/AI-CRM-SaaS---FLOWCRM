import type { Deal, Invoice, Workspace } from './types';
import { OPEN_STAGES, STAGES, invoiceBalance, invoiceTotal } from './utils';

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

const DAY = 86400000;

export function metrics(data: Workspace) {
  const now = Date.now();
  const open = data.deals.filter((d) => OPEN_STAGES.includes(d.stage));
  const won = data.deals.filter((d) => d.stage === 'won');
  const lost = data.deals.filter((d) => d.stage === 'lost');
  const closed = won.length + lost.length;
  const conversion = closed ? (won.length / closed) * 100 : 0;

  const paidRevenue = data.invoices.filter((i) => i.status === 'paid').reduce((s, i) => s + invoiceTotal(i), 0);
  const outstandingInvoices = data.invoices.filter((i) => i.status !== 'paid');
  const outstanding = outstandingInvoices.reduce((s, i) => s + invoiceBalance(i), 0);
  const overdue = data.invoices.filter((i) => i.status === 'overdue');

  const newLeads = data.customers.filter((c) => c.status === 'lead' && now - new Date(c.createdAt).getTime() < 30 * DAY);

  const pipelineValue = open.reduce((s, d) => s + d.value, 0);
  const weightedPipeline = open.reduce((s, d) => s + (d.value * d.probability) / 100, 0);

  const byStage = STAGES.map((s) => {
    const deals = data.deals.filter((d) => d.stage === s.id);
    return { ...s, count: deals.length, value: deals.reduce((sum, d) => sum + d.value, 0) };
  });

  const upcoming = data.appointments
    .filter((a) => new Date(a.start).getTime() >= now - 3600_000)
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

  const team = data.members.map((m) => {
    const memberDeals = data.deals.filter((d) => d.ownerId === m.id);
    const memberWon = memberDeals.filter((d) => d.stage === 'won');
    return {
      member: m,
      openDeals: memberDeals.filter((d) => OPEN_STAGES.includes(d.stage)).length,
      wonDeals: memberWon.length,
      wonValue: memberWon.reduce((s, d) => s + d.value, 0),
      pipeline: memberDeals.filter((d) => OPEN_STAGES.includes(d.stage)).reduce((s, d) => s + d.value, 0),
      customers: data.customers.filter((c) => c.ownerId === m.id).length,
      activities: data.activities.filter((a) => a.actorId === m.id).length,
    };
  });

  const revenue = monthlySeries;
  const current = revenue[revenue.length - 1].revenue;
  const previous = revenue[revenue.length - 2].revenue;
  const growth = previous ? ((current - previous) / previous) * 100 : 0;

  const staleFollowUps = data.customers.filter(
    (c) => c.status !== 'churned' && now - new Date(c.lastContactAt).getTime() > 7 * DAY,
  );

  const topCustomers = [...data.customers].sort((a, b) => b.lifetimeValue - a.lifetimeValue).slice(0, 5);

  return {
    totalCustomers: data.customers.length,
    activeCustomers: data.customers.filter((c) => c.status === 'customer').length,
    newLeads,
    activeDeals: open,
    openDealCount: open.length,
    pipelineValue,
    weightedPipeline,
    wonValue: won.reduce((s, d) => s + d.value, 0),
    winRate: conversion,
    paidRevenue,
    outstanding,
    outstandingCount: outstandingInvoices.length,
    overdue,
    overdueTotal: overdue.reduce((s, i) => s + invoiceTotal(i), 0),
    upcoming,
    byStage,
    team,
    revenue,
    growth,
    staleFollowUps,
    topCustomers,
    avgDeal: open.length ? pipelineValue / open.length : 0,
    expensesTotal: data.expenses.reduce((s, e) => s + e.amount, 0),
  };
}

export function dealsForStage(deals: Deal[], stage: string) {
  return deals.filter((d) => d.stage === stage);
}

export function revenueThisMonth(invoices: Invoice[]) {
  const now = new Date();
  return invoices
    .filter((i) => i.status === 'paid' && i.paidAt && new Date(i.paidAt).getMonth() === now.getMonth())
    .reduce((s, i) => s + invoiceTotal(i), 0);
}
