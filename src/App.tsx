import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useStore } from './lib/store';
import AppShell from './components/AppShell';
import { Toaster } from './components/ui';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Customers from './pages/Customers';
import CustomerDetail from './pages/CustomerDetail';
import Pipeline from './pages/Pipeline';
import FlowAI from './pages/FlowAI';
import Invoices from './pages/Invoices';
import Expenses from './pages/Expenses';
import Team from './pages/Team';
import Automations from './pages/Automations';
import Billing from './pages/Billing';
import Settings from './pages/Settings';

export default function App() {
  const { user } = useStore();

  if (!user) {
    return (
      <>
        <Login />
        <Toaster />
      </>
    );
  }

  return (
    <>
      <AppShell>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/customers" element={<Customers />} />
          <Route path="/customers/:id" element={<CustomerDetail />} />
          <Route path="/pipeline" element={<Pipeline />} />
          <Route path="/ai" element={<FlowAI />} />
          <Route path="/invoices" element={<Invoices />} />
          <Route path="/expenses" element={<Expenses />} />
          <Route path="/team" element={<Team />} />
          <Route path="/automations" element={<Automations />} />
          <Route path="/billing" element={<Billing />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AppShell>
      <Toaster />
    </>
  );
}
